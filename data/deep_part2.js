// 深度精讲扩展包（模块 5–6）：推理底层、量化算法、成本弹性、端侧部署、K8s GPU 调度、RDMA/Ring AllReduce、可观测与多模态
(function () {
  function attachDeep(topicId, deepHtml) {
    (window.AI_MODULES || []).forEach((m) => {
      const t = m.topics.find((x) => x.id === topicId);
      if (t) {
        t.deepHtml = deepHtml;
        t.readMin = Math.max(t.readMin || 5, 8);
      }
    });
  }

  function addTopic(modId, topic) {
    const m = (window.AI_MODULES || []).find((x) => x.id === modId);
    if (m && !m.topics.find((x) => x.id === topic.id)) {
      m.topics.push(topic);
    }
  }

  // ===== 模块 5 深度精讲 + 新增成本弹性 & 端侧部署专题 =====
  attachDeep('m5_t1', `
    <h3>1. KV Cache 代码层面的张量形状（一眼看透显存怎么涨）</h3>
    <pre># 每层维护一对缓存张量，形状为 [batch_size, num_kv_heads, seq_len, head_dim]
k_cache = torch.cat([k_cache, k_new], dim=2) # seq_len 每次 +1
v_cache = torch.cat([v_cache, v_new], dim=2)

# 实战估算：70B 模型（L=80, H_kv=8(GQA), d_head=128, FP16=2B）
# 单 Token = 2 × 80 × 8 × 128 × 2 = 327,680 B = 320 KB
# 单个 32K 长上下文请求 = 32,768 × 320 KB ≈ 10 GB KV Cache！
# 4 张 80G H100（共 320G）：扣掉 140G 权重，剩 180G 最多只能同时扛 ~18 个 32K 长请求！</pre>
    <h3>2. Roofline 模型与“临界 Batch Size”推导（面试高分题）</h3>
    <p>GPU 什么时候从显存带宽受限（Decode）变成算力受限？看<b>算术强度 = 计算量(FLOPs) / 访存量(Bytes)</b>：</p>
    <ul>
      <li>以 H100 为例：FP16 算力约 <b>989 TFLOPS</b>，显存带宽 <b>3.35 TB/s</b>，硬件拐点（Ridge Point）约 <code>989 / 3.35 ≈ 295 FLOPs/Byte</code>。</li>
      <li>FP16 下每搬运 1 个权重参数（2 字节），对 1 个 Token 只做 2 次浮点运算（1 次乘 + 1 次加），算术强度仅为 <b>1 FLOP/Byte</b>（算力浪费 99%！）。</li>
      <li>只有把 <b>Batch Size 堆到 ~200+</b>（搬运一次权重同时给 200 个用户算），才能真正吃满 GPU 算力——这就是为什么 <b>Continuous Batching + PagedAttention 把 Batch 堆大后，吞吐能暴涨数倍</b>！</li>
    </ul>
  `);

  attachDeep('m5_t3', `
    <h3>1. 量化底层数学：对称量化 vs 非对称量化 &amp; PTQ 校准</h3>
    <pre># 线性量化公式（将浮点 x 映射到 INT8 [-128, 127]）：
q = clamp( round(x / scale) + zero_point,  q_min, q_max )
x_dequant = (q - zero_point) * scale</pre>
    <ul>
      <li><b>激活异常值（Outliers）痛点</b>：大模型权重很平滑，但<b>激活值里总有 0.1% 极个别通道数值特别大（比如普通值是 1，它飙到 80）</b>！如果直接拿最大值 80 当量程，其余 99.9% 的正常小值全被压成 0，精度直接崩盘！</li>
      <li><b>KL 散度校准（TensorRT 经典）</b>：把激活分布统计成 2048 个柱状图桶，尝试不同截断阈值 T，挑一个让量化分布 Q 与原始分布 P <b>KL 散度最小</b>的阈值。</li>
      <li><b>AWQ（激活感知权重压缩）天才思路</b>：通过少量校准数据找出对应“大激活通道”的 <b>1% 显著权重</b>，先乘以放大系数 s 保护它们不被压坏，反量化时再除以 s 还原——无需反向传播、几分钟压完，INT4 几乎无损！</li>
      <li><b>GPTQ 思路</b>：逐列量化权重矩阵时，利用二阶海森矩阵（Hessian）把当前列量化产生的误差，精准分摊补偿到还没量化的剩余列中去！</li>
    </ul>
  `);

  addTopic('mod5', {
    id: 'm5_t5',
    title: '深度精讲：推理成本算账、弹性伸缩陷阱与边缘端侧部署',
    subtitle: '云 API vs 自建 GPU 拐点怎么算？弹性扩容三大陷阱与 ONNX/GGUF 排坑',
    source: '推理成本弹性与端侧部署专题',
    readMin: 7,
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
      <h3>1. 混部与超卖的艺术与风险</h3>
      <p>白天在线推理吃满 GPU，深夜流量跌到 10% 时，把<b>离线批处理任务（如夜间批量文档摘要、离线数据合成、模型评估 Eval）</b>混部到同一批推理卡上，给在线请求设最高优先级抢占权，能把整集群 GPU 综合利用率从 25% 拉高到 <b>70%+</b>！</p>
      <h3>2. 边缘端侧部署（手机 NPU / Mac / 边缘盒子）全流程排坑</h3>
      <pre>PyTorch 模型 → 导出 ONNX → onnx-simplifier 图优化（常量折叠/消冗余节点）
            → 校准量化（INT8/INT4）→ 目标引擎编译（GGUF / TensorRT / CoreML / NPU SDK）</pre>
      <ul>
        <li><b>最常见 3 个坑</b>：① 没跑 <code>onnx-simplifier</code> 导致动态 Shape 报错；② 遇到引擎不支持的自定义算子（需替换等价标准 Op）；③ <b>量化校准集不具代表性</b>（拿英文维基校准中文医疗模型，上线精度雪崩！）。</li>
        <li><b>端云协同黄金分工</b>：简单意图/隐私敏感/离线草稿在端侧 1B~3B 小模型（GGUF/NPU）毫秒级处理；复杂长推理无缝路由到云端大模型。</li>
      </ul>
    `
  });

  // ===== 模块 6 深度精讲 + 新增高性能网络/Ring AllReduce + GPU 调度/可观测 + 多模态专题 =====
  attachDeep('m6_t1', `
    <h3>LLM-as-a-Judge 评分 Prompt 工程模板（防偏见版）</h3>
    <pre>【评分细则 Rubric（仅二分类 Pass / Fail）】
- Pass：回答完全忠实于给定参考文档，直接回答了用户问题，无虚构数字或条款。
- Fail：出现任何文档未提及的编造信息、答非所问、或过度冗余超过 300 字。

请严格按 JSON 输出：
{"reasoning": "先逐条核对事实依据...", "verdict": "Pass" 或 "Fail"}</pre>
    <p><b>校准指标</b>：抽 50 条样本让人和 AI 裁判同时打分，计算 <b>Cohen's Kappa 一致率</b>，达到 <b>0.80+</b> 才说明这个 AI 裁判可信，可以接入 CI/CD 自动拦截退化版本！</p>
  `);

  addTopic('mod6', {
    id: 'm6_t5',
    title: '深度精讲：高性能网络（bps 换算、RoCE 无损与 Ring AllReduce 算法）',
    subtitle: '千卡集群通信命门：一图看懂 Ring AllReduce 如何榨干每张网卡带宽',
    source: '高性能网络 RDMA / NCCL / IB 深度专题',
    readMin: 8,
    html: `
      <div class="analogy-box">
        <div class="ab-label">💡 为什么网络带宽换算总让人算错 8 倍？</div>
        网卡标称 <b>400 Gbps</b>（小写 b = bit），而显存和文件大小是 <b>GB</b>（大写 B = Byte，1 Byte = 8 bits）！<br/>
        所以一张 400 Gbps 网卡的理论极限速度是 <code>400 / 8 = 50 GB/s</code>，扣除协议头开销后<b>有效带宽约 45 GB/s</b>！
      </div>
      <h3>Ring AllReduce 环形集合通信示意图（NCCL 核心算法）</h3>
      <div class="svg-box">
        <svg viewBox="0 0 680 185" xmlns="http://www.w3.org/2000/svg">
          <rect x="14" y="16" width="310" height="152" rx="10" fill="#eff6ff" stroke="#0284c7" stroke-width="1.8"/>
          <text x="169" y="40" fill="#0284c7" font-size="12" text-anchor="middle" font-weight="bold">阶段 1：Reduce-Scatter（环形累加）</text>
          <text x="169" y="66" fill="#1e293b" font-size="10.5" text-anchor="middle">N 张卡连成一个环：GPU0 → GPU1 → GPU2 → GPU3 → GPU0</text>
          <text x="169" y="90" fill="#334155" font-size="10" text-anchor="middle">把梯度切 N 份，每卡只发 1 份给右手邻居并累加</text>
          <text x="169" y="114" fill="#334155" font-size="10" text-anchor="middle">走 N-1 步后，每张卡各拿到其中 1 份的【完整总和】</text>
          <text x="169" y="144" fill="#0284c7" font-size="10.5" text-anchor="middle" font-weight="bold">每卡发送量 = (N-1)/N · D</text>

          <path d="M324 92 L356 92" stroke="#059669" stroke-width="2.2"/>
          <rect x="356" y="16" width="310" height="152" rx="10" fill="#ecfdf5" stroke="#059669" stroke-width="1.8"/>
          <text x="511" y="40" fill="#059669" font-size="12" text-anchor="middle" font-weight="bold">阶段 2：All-Gather（环形广播）</text>
          <text x="511" y="66" fill="#1e293b" font-size="10.5" text-anchor="middle">每张卡把自己手里那 1 份完整总和继续沿环传递</text>
          <text x="511" y="90" fill="#334155" font-size="10" text-anchor="middle">再走 N-1 步，所有 N 张卡全部集齐完整梯度！</text>
          <text x="511" y="114" fill="#059669" font-size="10.5" text-anchor="middle" font-weight="bold">总通信量 = 2 · (N-1)/N · D ≈ 2D</text>
          <text x="511" y="144" fill="#d97706" font-size="10" text-anchor="middle">✨ 神奇结论：卡数 N 越多，每卡带宽压力竟然不变！</text>
        </svg>
      </div>
    `,
    deepHtml: `
      <h3>1. InfiniBand vs RoCEv2（无损以太网 3 件套）</h3>
      <ul>
        <li><b>InfiniBand（IB）</b>：原生硬件级流控（Credit-based），天生不丢包、延迟极低，但交换机和网卡生态贵且绑定单一厂商。</li>
        <li><b>RoCEv2（RDMA over Converged Ethernet）</b>：在普通高速以太网上跑 RDMA，便宜很多，但因为 RDMA 对丢包极其敏感（一丢包吞吐直接雪崩！），交换机必须配齐 3 件套：
          <ol>
            <li><b>PFC（优先流控）</b>：接收缓冲区快满时发 Pause 帧喊上游暂停发包，保证“绝不丢包”；</li>
            <li><b>ECN（显式拥塞通知）</b>：队列刚有点拥堵就给包打标记，通知发送端平滑降速，防止触发 PFC 死锁风暴；</li>
            <li><b>DSCP 优先级映射</b>：把 RoCE 训练流量单独隔离进高优队列，不被普通日志/存储流量干扰。</li>
          </ol>
        </li>
      </ul>
      <h3>2. 五大 NCCL 集合通信原语一眼记清</h3>
      <table class="mini-table">
        <tr><th>通信原语</th><th>在干嘛</th><th>对应并行场景</th></tr>
        <tr><td><b>All-Reduce</b></td><td>汇总各卡数据求和，并把总和发给所有卡</td><td>DP 同步梯度、TP 汇总矩阵结果</td></tr>
        <tr><td><b>All-Gather</b></td><td>把各卡手里的一小片拼成完整一份给所有人</td><td>ZeRO-3 / FSDP 前向拉取完整权重</td></tr>
        <tr><td><b>Reduce-Scatter</b></td><td>先求和，再把结果切分每人只留自己那一片</td><td>ZeRO-2/3 反向规约并分片梯度</td></tr>
        <tr><td><b>All-to-All</b></td><td>每张卡给其他每张卡发不同的专属数据</td><td><b>MoE 专家并行（EP）</b>把 Token 路由给对应专家</td></tr>
        <tr><td><b>Broadcast / P2P</b></td><td>1 对多广播 / 相邻节点点对点传激活</td><td>PP 流水线并行、PD 分离传 KV Cache</td></tr>
      </table>
    `
  });

  addTopic('mod6', {
    id: 'm6_t6',
    title: '深度精讲：K8s GPU 调度装箱、可观测高基数治理与多模态 Diffusion',
    subtitle: 'Bin-Packing 怎么消灭 GPU 碎片？高基数为什么会打爆监控库？扩散模型怎么画画？',
    source: 'GPU 调度 + 可观测 + 多模态深度专题',
    readMin: 7,
    html: `
      <h3>1. K8s GPU 调度 3 大核心机制（Volcano / Kueue）</h3>
      <ul>
        <li><b>All-or-Nothing（Gang Scheduling 成组调度）</b>：一个分布式训练任务要 8 张卡，如果集群只剩 6 张，绝对不能先占着 6 张干等（否则多个任务互相卡死造成死锁），必须凑齐 8 张才一次性发车！</li>
        <li><b>Bin-Packing（装箱算法）治碎片</b>：优先把新任务塞进<b>已经用了一部分的节点</b>（尽量塞满一台机器再开下一台），把整块空闲的 8 卡整机留给大训练任务；同时推行<b>显存规格对齐</b>（如统一按 10GB 整数倍申请）。</li>
        <li><b>优先级抢占（Preemption）</b>：线上高优推理流量激增时，自动暂停/驱逐低优离线训练任务释放 GPU。</li>
      </ul>
      <h3>2. LLM 可观测性必防大坑：高基数（High-Cardinality）打爆监控库</h3>
      <p><b>错误做法</b>：把 <code>user_id</code>、<code>session_id</code> 或 <code>prompt_text</code> 直接放进 Prometheus 指标的 Label 里 → 100 万用户瞬间产生 100 万条时间序列，直接把 TSDB 监控库内存打爆！<br/>
      <b>正确做法（冷热分离）</b>：<b>低基数维度</b>（如 <code>model_name</code>、<code>env</code>、<code>status_code</code>）进 Prometheus 算 P95 延迟与告警；<b>高基数明细</b>（完整 Prompt/回答/逐 Token 时间戳/W3C <code>traceparent</code>）进 ClickHouse / Elastic / Langfuse 做 Trace 链路检索，并按 1%~10% 采样 + 100% 保留报错与慢请求！</p>
    `,
    deepHtml: `
      <h3>3. 多模态 VLM 训练三步走 &amp; 扩散模型（Diffusion）原理</h3>
      <ul>
        <li><b>VLM（视觉语言模型）怎么训出来的？</b>
          <ol>
            <li><b>对齐预训练</b>：冻结 ViT 和 LLM，只训练中间的线性投影层（Projector/MLP），让 LLM 听懂视觉特征；</li>
            <li><b>视觉指令微调（SFT）</b>：放开投影层与 LLM（甚至部分 ViT），用海量「图片 + 多轮问答」数据微调。</li>
          </ol>
        </li>
        <li><b>扩散模型（Stable Diffusion / FLUX）怎么把文字变成高清图？</b>
          <pre>1. 压缩空间（VAE）：不在 1024×1024 像素上硬算，先压进小 64 倍的 Latent 隐空间省算力；
2. 逐步去噪（UNet / DiT）：从一团纯高斯随机噪声出发，每一步结合文本向量（CLIP/T5）预测并减去一点噪声（走 20~50 步）；
3. 还原高清图：把去噪干净的 Latent 喂给 VAE 解码器，还原成 1024×1024 高清彩图！</pre>
        </li>
      </ul>
    `
  });
})();
