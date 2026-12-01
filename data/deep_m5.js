// 模块 5 教科书级深度精读（全 5 节：Prefill/Decode/Roofline + vLLM五大引擎机制 + 量化底层数学 + CUDA调优 + 成本弹性/端侧部署）
(function () {
  function attach(id, deepHtml, mins) {
    (window.AI_MODULES || []).forEach((m) => {
      const t = m.topics.find((x) => x.id === id);
      if (t) { t.deepHtml = deepHtml; t.readMin = mins || 13; }
    });
  }

  function addTopic(modId, topic) {
    const m = (window.AI_MODULES || []).find((x) => x.id === modId);
    if (m && !m.topics.find((x) => x.id === topic.id)) m.topics.push(topic);
  }

  attach('m5_t1', `
    <h3>① KV Cache 代码形态与 70B 真实显存账本</h3>
    <pre># 推理时，每一层都维护一对缓存张量，形状：[batch_size, num_kv_heads, seq_len, head_dim]
k_cache = torch.cat([k_cache, k_new], dim=2)  # Decode 每步 seq_len + 1
v_cache = torch.cat([v_cache, v_new], dim=2)

# 🌰 实战手算 Llama-3 70B（L=80层, H_kv=8用了GQA, d_head=128, FP16=2字节）：
# 单 Token KV Cache = 2 × 80 × 8 × 128 × 2 = 327,680 B = 320 KB
# 1 个 32K 长上下文请求 = 32,768 × 320 KB ≈ 10.0 GB！
# 4 张 80G H100（共 320 GB）：权重占 140 GB，剩 180 GB → 最多同时扛 ~18 个 32K 长请求！</pre>

    <h3>② Roofline 模型与“临界 Batch Size”硬核推导（LLM Infra 必考！）</h3>
    <p>GPU 什么时候从显存带宽受限（Memory-bound）变成算力受限（Compute-bound）？核心看<b>算术强度（Arithmetic Intensity）= 计算量 FLOPs / 访存量 Bytes</b>：</p>
    <ul>
      <li>以 <b>H100 SXM</b> 为例：FP16 Tensor Core 算力约 <b>989 TFLOPS</b>，HBM3 显存带宽 <b>3.35 TB/s</b>，硬件平衡拐点（Ridge Point）≈ <code>989 / 3.35 ≈ 295 FLOPs/Byte</code>。</li>
      <li>在 <b>Batch = 1 的 Decode 阶段</b>：FP16 每搬运 1 个权重参数（2 字节），对 1 个 Token 只做 1 次乘 + 1 次加（2 FLOPs）→ 算术强度仅为 <b>1 FLOP/Byte</b>（GPU 算力 99.6% 在干等！）。</li>
      <li>当我们用 Batch 把 <b>200~300 个并发用户</b>打包在一起做 Decode：<b>权重只搬运 1 次，却同时算了 250 个用户的矩阵乘</b>，算术强度飙到 ~250 FLOPs/Byte，终于把昂贵的 Tensor Core 喂饱！</li>
    </ul>

    <h3>③ 面试官 3 连环深挖 Q&amp;A</h3>
    <p><b>Q1：既然把 Batch 堆到 256 能吃满算力，那我把 Batch 堆到 1024 是不是更好？</b><br/>
    答：不是！第一，KV Cache 显存会先 OOM 爆掉；第二，超过临界 Batch Size 后进入算力受限区，每步 Decode 延迟（TPOT）开始线性上升，用户会肉眼感觉到吐字变卡（违反 SLA，比如要求 TPOT &lt; 50ms）。</p>
    <p><b>Q2：为什么说 Decode 阶段连 KV Cache 本身也在抢显存带宽？</b><br/>
    答：大 Batch + 长上下文时，Attention 层每步要把所有用户的历史 KV Cache 从 HBM 全部读一遍（几百 GB！），哪怕权重做了 INT4 量化，长文本 Decode 最终也会卡在读取 KV Cache 的带宽上——这就是为什么现代引擎还要做 <b>FP8 KV Cache 量化</b> 和 <b>GQA / MLA</b>！</p>
  `, 13);

  attach('m5_t2', `
    <h3>① PagedAttention 调度循环伪代码（看清物理块怎么分配与回收）</h3>
    <pre>BLOCK_SIZE = 16  # 每个物理显存块固定存 16 个 Token 的 K/V

def step_schedule(running_reqs, waiting_queue, free_physical_blocks):
    # 1. Continuous Batching：踢出刚吐出 &lt;EOS&gt; 的请求，瞬间归还它占用的所有物理块！
    for req in list(running_reqs):
        if req.is_finished():
            free_physical_blocks.extend(req.block_table)
            running_reqs.remove(req)

    # 2. 从等待队列塞入新请求（只要空闲物理块够装它的 Prompt）
    while waiting_queue and len(free_physical_blocks) >= waiting_queue[0].needed_blocks():
        new_req = waiting_queue.pop(0)
        new_req.block_table = [free_physical_blocks.pop() for _ in range(new_req.needed_blocks())]
        running_reqs.append(new_req)

    # 3. 为每个正在 Decode 的请求按需追加 1 个新块（仅当当前尾块写满 16 词时才申请！）
    for req in running_reqs:
        if req.seq_len % BLOCK_SIZE == 0:
            if not free_physical_blocks:
                evict_lowest_priority_req(running_reqs, free_physical_blocks)  # Swap 或 Recompute 抢占！
            req.block_table.append(free_physical_blocks.pop())</pre>

    <h3>② Prefix Caching 链式哈希 + Radix Tree 底层细节</h3>
    <p>vLLM 用<b>链式哈希（Block Hash = hash(前一块Hash + 当前16个Token ID)）</b>实现自动前缀缓存；SGLang 更进一步，用 <b>Radix Tree（压缩前缀树）</b>把所有历史请求的 KV Block 组织成一棵树，结合 LRU 淘汰策略，支持多轮对话、Few-Shot、Tree-of-Thought 共享前缀的极速零拷贝命中！</p>

    <h3>③ 投机采样（Speculative Decoding）为什么数学上 100% 无损？</h3>
    <p>设小模型猜词 $x$ 的概率为 $q(x)$，大模型并行验算后给出的真实概率为 $p(x)$：</p>
    <ul>
      <li>若 $p(x) \ge q(x)$（大模型比小模型更认可这个词）→ <b>100% 直接接受！</b></li>
      <li>若 $p(x) < q(x)$ → 以概率 $p(x)/q(x)$ 接受；若拒绝，则从残差分布 $\text{norm}(\max(0, p - q))$ 里重新采样 1 个词并丢弃后面所有猜词。</li>
      <li>经过严格概率论推导，最终吐出的每个词的概率分布<b>严格等于纯大模型 $p(x)$</b>，一丁点质量损失都没有！</li>
    </ul>

    <h3>④ Chunked Prefill vs PD 分离怎么选？</h3>
    <table class="mini-table">
      <tr><th>方案</th><th>原理</th><th>适用规模</th></tr>
      <tr><td><b>Chunked Prefill（分块预填充）</b></td><td>把 32K 长 Prompt 切成 512~1024 Token 小块，每次夹在 Decode 间隙里偷着算一小块</td><td><b>单机 / 中小集群首选</b>（无需额外部署多机 RDMA，大幅缓解卡顿）</td></tr>
      <tr><td><b>PD 分离（Disaggregation）</b></td><td>独立 Prefill 池 + 独立 Decode 池，算完走 RDMA/NIXL 直传 KV Cache</td><td><b>大厂大规模高并发集群</b>（Prefill 和 Decode 可配不同型号 GPU 和不同并行度！）</td></tr>
    </table>
  `, 14);

  attach('m5_t3', `
    <h3>① 量化底层公式与“激活异常值（Outliers）”致命痛点</h3>
    <pre># 对称量化（最简单，zero_point = 0）：
scale = max(|x|) / 127
q = clamp(round(x / scale), -127, 127)
x_hat = q * scale

# 非对称量化（适合分布不对称的激活值，如 ReLU 输出全为正）：
scale = (x_max - x_min) / 255
zero_point = round(-x_min / scale)</pre>
    <p><b>大模型量化的头号天敌——激活异常值（Outliers）</b>：当模型参数超过 6.7B 时，激活张量里会稳定出现大约 <b>0.1% 的极个别通道数值飙到 50~100</b>（其余 99.9% 都在 [-2, 2]）。如果直接按最大值 100 算 scale，正常数值全被四舍五入压成 0，模型瞬间变智障！</p>

    <h3>② 四大工业级破局算法一眼看穿</h3>
    <ul>
      <li><b>SmoothQuant（W8A8 权重+激活双量化）</b>：把激活通道里那 0.1% 的巨大数值“平滑转移”一部分到权重上（<code>X · W = (X / s) · (s · W)</code>），让两者都变得平滑好量化，直接吃满 GPU INT8 Tensor Core！</li>
      <li><b>AWQ（W4A16 激活感知权重量化）</b>：用少量校准集找出对应大激活的 <b>1% 显著权重通道</b>，量化前先放大 s 倍保护它们，反量化时再缩小 s 倍——不需反向传播、几分钟压完、INT4 精度极高且推理极快！</li>
      <li><b>GPTQ（W4A16 二阶误差补偿）</b>：逐列量化权重时，利用二阶海森矩阵的逆把当前列的量化误差分摊补偿到未量化的剩余列中，最小化整层输出误差 <code>||WX - W_q X||²</code>。</li>
      <li><b>FP8（E4M3 vs E5M2）</b>：H100/H200/Blackwell 原生硬件加速！<b>E4M3</b>（4位指数+3位尾数，精度高）用于前向权重与激活；<b>E5M2</b>（5位指数+2位尾数，动态范围大）用于反向梯度防溢出。</li>
    </ul>

    <h3>③ 面试官 3 连环深挖 Q&amp;A</h3>
    <p><b>Q1：W4A16（只量化权重到 INT4，激活保持 FP16）和 W8A8（权重激活全 INT8）分别适合什么场景？</b><br/>
    答：<b>W4A16（AWQ/GPTQ）</b>把权重压到 1/4，在<b>中小 Batch 的 Decode 显存带宽受限场景</b>提速最猛；<b>W8A8 / FP8</b> 能真正调用 GPU 的 INT8/FP8 矩阵计算核（算力翻倍），在<b>大 Batch 高并发或长 Prefill 算力受限场景</b>吞吐最高！</p>
    <p><b>Q2：为什么做 PTQ（训练后量化）时，校准数据集（Calibration Set）选不好会导致精度雪崩？</b><br/>
    答：PTQ 靠校准集统计激活分布和显著通道。如果你要部署中文医疗问答模型，却拿英文维基百科当校准集，统计出来的激活通道完全错位，线上真实中文医疗词进来直接精度暴跌！校准集必须从真实业务分布抽样 128~512 条。</p>
  `, 14);

  attach('m5_t4', `
    <h3>① GPU/CUDA 性能调优三大底层武器（Chris Fregly 核心精华）</h3>
    <ol>
      <li><b>算子融合（Kernel Fusion / Triton / <code>torch.compile</code>）</b>：
        <pre># 未融合：算一次 RMSNorm + 残差相加，需要 4 次 HBM 显存读写！
y = x + residual   # 读 x, residual → 写 y 到 HBM
z = rms_norm(y)    # 再从 HBM 读 y → 算完写 z 到 HBM

# 融合后（1 个 Triton Kernel）：读一次 x, residual 到高速片上寄存器 → 顺手做完加法+RMSNorm → 只写回 1 次 z！
# 访存量直接砍半，Decode 延迟立降 20%~35%！</pre>
      </li>
      <li><b>CUDA Graphs（消除 CPU 发射延迟）</b>：Decode 每步只算 1 个 Token，单个 GPU Kernel 跑完只要 5 微秒，但 CPU 逐个调度发射 Kernel 就要花 10 微秒——<b>GPU 全程在等 CPU 发指令！</b>CUDA Graphs 把一整步 Decode 的几百个 Kernel 录制成一个静态执行图，CPU 只需下发 <b>1 次图启动指令</b>，彻底消除 CPU 瓶颈！</li>
      <li><b>Goodput（有效吞吐）而非盲目追求 100% GPU 利用率</b>：在生产中必须定义 SLO（如 TTFT &lt; 500ms, TPOT &lt; 40ms），只有<b>同时满足 SLO 的吞吐</b>才叫 Goodput。</li>
    </ol>

    <h3>② 模型路由（Model Routing）实战降本代码思路</h3>
    <p>在 AI 网关层训练一个极轻量的意图难度分类器（耗时 10ms）：80% 常规总结/翻译/客服问答路由给 <code>Qwen-2.5-7B</code> 或 <code>DeepSeek-Chat</code>（成本极低），仅 20% 复杂代码/数学推理路由给旗舰大模型，<b>综合质量几乎持平，月度账单立省 65%~75%</b>！</p>
  `, 12);

  addTopic('mod5', {
    id: 'm5_t5',
    title: '深度精讲：推理成本算账、弹性伸缩陷阱与边缘端侧部署',
    subtitle: '云 API vs 自建 GPU 拐点手算、混部超卖风险与 ONNX/GGUF 转换排坑',
    source: '推理成本弹性与端侧部署深度专题',
    readMin: 12,
    html: `
      <h3>1. 云 API vs 自建 GPU 盈亏平衡点怎么算？</h3>
      <table class="mini-table">
        <tr><th>场景特征</th><th>最优选择</th><th>底层算账逻辑</th></tr>
        <tr><td><b>初期 / 流量波动极高 / 深夜没请求</b></td><td><b>云端 Token API</b></td><td>固定成本为 0，按量付费；自建卡深夜闲置都在白烧钱</td></tr>
        <tr><td><b>高且平稳流量（GPU 利用率 &gt; 40%）+ 隐私合规</b></td><td><b>自建 vLLM / SGLang 集群</b></td><td>规模效应显现，单百万 Token 成本可压到云 API 的 1/3 ~ 1/5</td></tr>
      </table>
      <h3>2. GPU 弹性伸缩 3 大真实陷阱</h3>
      <ol>
        <li><b>冷启动太慢</b>：拉镜像 + 下载 140GB 权重 + 加载进显存动辄 3~5 分钟，高峰来了根本来不及扩容 → <b>解法</b>：本地 NVMe 预热权重池 + Safetensors 零拷贝加载 + 分级水位提前扩容。</li>
        <li><b>预热烧钱</b>：刚弹出的副本流量还没打满，却占着昂贵的 H100。</li>
        <li><b>抖动陷阱（Thrashing）</b>：缩容太激进，刚关机 2 分钟下一波流量又来，反复冷启动。必须加<b>冷却窗口（Cooldown，如 10~15 分钟）</b>。</li>
      </ol>
    `,
    deepHtml: `
      <h3>① 手算一笔真实账：到底日均多少 Token 才值得自建 GPU？</h3>
      <pre>假设租 1 台 8×H100 节点月租 ≈ ¥150,000（约 ¥5,000/天），部署 70B 模型（FP8）：
• 满载有效输出吞吐约 3,000 tokens/s；按全天平均 30% 有效利用率算：
  日产有效输出 = 3,000 × 0.30 × 86,400 ≈ 7,776 万 tokens/天
• 自建折合单价 = ¥5,000 / 77.76 ≈ ¥64 / 百万 tokens（若利用率压到 60%，可低至 ¥32）
• 结论：如果你的业务日消耗还不到 1,000 万 tokens，或波峰波谷差 10 倍，买云 API 比自建便宜得多！</pre>

      <h3>② 混部与超卖：把夜间闲置 GPU 榨干</h3>
      <p>白天在线推理吃满 GPU，深夜流量跌到 10% 时，通过 K8s 优先级调度把<b>离线批处理任务（批量文档切片摘要、离线数据合成、大模型自动 Eval）</b>混部到同一批推理卡上，给在线服务设最高抢占优先级（白天流量一来秒级驱逐离线任务），可把全集群 GPU 综合利用率从 25% 提到 <b>70%+</b>！</p>

      <h3>③ 边缘端侧部署（手机 NPU / Mac / 边缘盒子）全流程排坑</h3>
      <pre>PyTorch 模型 → 导出 ONNX → onnx-simplifier 图优化（常量折叠/消冗余节点）
            → 校准量化（INT8/INT4）→ 目标引擎编译（GGUF / TensorRT / CoreML / NPU SDK）</pre>
      <ul>
        <li><b>排坑 1（动态 Shape 失败）</b>：很多 NPU/TensorRT 引擎需要提前指定最小/最优/最大输入形状（Optimization Profile），且必须先跑 <code>onnx-simplifier</code> 消除动态冗余算子。</li>
        <li><b>排坑 2（内存与发热功耗墙）</b>：手机内存（8~12GB）要和操作系统及其他 App 共用，端侧模型权重通常硬卡在 <b>1.5B~3B INT4（~2GB 以内）</b>，连续推理超过 3 分钟就可能触发手机过热降频！</li>
        <li><b>端云协同黄金架构</b>：隐私敏感/离线草稿/简单意图路由由端侧 3B 小模型（GGUF/NPU）50ms 本地消化；遇到复杂长逻辑无缝透传云端旗舰模型。</li>
      </ul>
    `
  });
})();
