// 模块 6 教科书级深度精读（全 6 节：LLM-as-a-Judge + 生产6层架构 + GPU池化调度 + 可观测/VLM + 高性能网络/Ring AllReduce + K8s装箱/Diffusion）
(function () {
  function attach(id, deepHtml, mins) {
    (window.AI_MODULES || []).forEach((m) => {
      const t = m.topics.find((x) => x.id === id);
      if (t) { t.deepHtml = deepHtml; t.readMin = mins || 12; }
    });
  }

  function addTopic(modId, topic) {
    const m = (window.AI_MODULES || []).find((x) => x.id === modId);
    if (m && !m.topics.find((x) => x.id === topic.id)) m.topics.push(topic);
  }

  attach('m6_t1', `
    <h3>① 生产级 LLM-as-a-Judge 评分模板与防偏见代码</h3>
    <pre>JUDGE_PROMPT = """你是一位严格的质量评审专家。请按以下二分类 Rubric 评判回答：
- Pass：回答完全忠实于参考资料，直接解决用户问题，无任何编造数字/条款，且字数精炼。
- Fail：出现任何资料未提及的幻觉、答非所问、或废话冗余超过 300 字。

请严格只输出 JSON（先写逐条核对理由，再给 verdict）：
{"reasoning": "...", "verdict": "Pass" 或 "Fail"}"""

# 防位置偏见（A/B 成对比较标准写法）：
def unbiased_pairwise_judge(q, ans_a, ans_b):
    r1 = call_judge(q, first=ans_a, second=ans_b)  # 正序测一次
    r2 = call_judge(q, first=ans_b, second=ans_a)  # 反序测一次
    if r1.winner == "first" and r2.winner == "second": return "A"
    if r1.winner == "second" and r2.winner == "first": return "B"
    return "Tie"  # 顺序一换结论就变 → 判定为平局，彻底消灭位置偏见！</pre>

    <h3>② 裁判校准与 CI/CD 自动化质量门禁（Regression Gate）</h3>
    <ul>
      <li><b>怎么证明你的 AI 裁判靠谱？</b>抽 50~100 条真实样本，让业务专家和 AI 裁判盲评，计算 <b>Cohen's Kappa 一致率</b>（剔除随机猜对概率后的一致性），达到 <b>0.80+</b> 才允许上线自动评测！</li>
      <li><b>接入 CI/CD</b>：每次修改 Prompt、调整 Chunk 大小或升级模型，Git PR 自动在 150 条 Golden Dataset 上跑一遍评测——如果 Pass Rate 下降超过 2% 或平均延迟涨超 20%，<b>CI 直接拦截合并，拒绝带病上线</b>！</li>
    </ul>
  `, 12);

  attach('m6_t2', `
    <h3>① 生产级 AI Gateway 6 层防线核心工程代码骨架</h3>
    <pre>async def handle_ai_request(req):
    # 1. 输入护栏：PII 自动脱敏（手机号/身份证替换成占位符）+ 注入攻击拦截
    clean_text, pii_map = mask_pii(req.user_text)
    if await injection_guard.is_malicious(clean_text):
        return {"error": "请求触发安全策略拦截"}

    # 2. 网关限流 + 难度路由 + 降级熔断（主模型挂了 100ms 自动切备用厂商！）
    model = "qwen-7b" if classify_difficulty(clean_text) == "easy" else "flagship-model"
    try:
        ctx = await retrieve_context(clean_text, user_role=req.role)
        raw_ans = await call_llm_with_circuit_breaker(model, ctx, clean_text, timeout=25)
    except UpstreamError:
        raw_ans = await call_llm_fallback("backup-model", ctx, clean_text)

    # 3. 输出护栏：校验格式 + 查事实忠实度（不通过自动重试 1 次，仍失败返回安全兜底话术）
    if not output_guard.verify(raw_ans, ctx):
        raw_ans = "抱歉，当前检索资料不足以准确回答您的问题，建议联系人工客服。"

    # 4. 还原 PII + 异步写入全链路 Trace 与隐式反馈埋点
    final_ans = unmask_pii(raw_ans, pii_map)
    bg_tasks.add(log_trace_and_cost, req.trace_id, model, final_ans)
    return {"answer": final_ans, "trace_id": req.trace_id}</pre>

    <h3>② 隐式用户反馈数据飞轮怎么埋点？（大厂真实做法）</h3>
    <ul>
      <li><b>强正反馈信号</b>：用户点击了“复制代码/文案”、点击了参考出处链接、采纳了自动补全。</li>
      <li><b>强负反馈信号</b>：回答刚生成 10 秒内用户点“重新生成”、立刻发了一句“不对，我说的是……”、或点击“转人工”。</li>
      <li><b>黄金偏好对来源</b>：用户在编辑器里手动修改了 AI 生成的初稿并最终保存——<code>(初稿=Rejected, 用户修改稿=Chosen)</code> 直接构成最高质量的 DPO 微调数据，越用越聪明！</li>
    </ul>
  `, 12);

  attach('m6_t3', `
    <h3>① GPU 切分底层对比与拓扑感知调度（Topology-Aware）</h3>
    <ul>
      <li><b>MIG（Multi-Instance GPU）底层原理</b>：在 A100/H100 硬件内部直接物理隔离 SM 计算单元、L2 缓存、显存控制器与片上带宽。就算实例 A 写出非法 CUDA 内存访问崩溃，实例 B 纹丝不动！缺点：切分规格固定（如 1g.10gb / 2g.20gb / 3g.40gb），且不能动态热改。</li>
      <li><b>MPS（Multi-Process Service）</b>：允许多个进程共享同一张卡的 SM 算力并发跑小模型，提升利用率，但<b>没有显存硬隔离和故障隔离</b>，一个进程 OOM 可能拖垮整卡。</li>
      <li><b>K8s 拓扑感知为什么极其关键？</b>一台 8 卡服务器里，0~3 号卡挂在 CPU Socket 0 下，4~7 号卡挂在 Socket 1 下。如果 K8s 乱调度把一个 2 卡任务分到了 0 号卡和 7 号卡（跨 PCIe/QPI 总线），通信速度直接暴跌 <b>3~5 倍</b>！必须开启 Topology Manager 保证多卡任务落在同一 NVLink/PCIe 互联域内。</li>
    </ul>
  `, 11);

  attach('m6_t4', `
    <h3>① LLM Tracing 父子 Span 树结构与逐 Token 打点</h3>
    <pre>{
  "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",  // W3C traceparent 透传全链路
  "root_span": "agent_chat_run (total: 2480ms, cost: $0.0042)",
  "children": [
    {"span": "query_rewrite",   "ms": 180,  "in_tok": 220,  "out_tok": 25},
    {"span": "hybrid_retrieve", "ms": 42,   "vec_hits": 30, "bm25_hits": 30},
    {"span": "rerank_top15",    "ms": 38,   "kept": 5},
    {"span": "llm_generate",    "ms": 2210, "ttft_ms": 340, "tpot_ms": 18.7, "out_tok": 100}
  ]
}</pre>
    <h3>② 现代 VLM（如 Qwen-VL / GPT-4o）如何解决“高分辨率大图看不清小字”？</h3>
    <p>早期 LLaVA 强行把所有图片压缩成 <code>336×336</code> 正方形，导致一张长截图/财报表格里的文字全糊成马赛克！现代 VLM 采用 <b>动态分辨率切块（Dynamic Resolution / AnyRes）</b>：按图片真实长宽比切成多个 <code>448×448</code> 高清子图块 + 1 张全局缩略图分别过 ViT 编码器，再拼在一起喂给 LLM，连财报里最小号的脚标数字都能清晰识别！</p>
  `, 11);

  addTopic('mod6', {
    id: 'm6_t5',
    title: '深度精讲：高性能网络（bps 换算、RoCE 无损与 Ring AllReduce 算法）',
    subtitle: '千卡集群通信命门：一图看懂 Ring AllReduce 如何榨干每张网卡带宽',
    source: '高性能网络 RDMA / NCCL / IB 深度专题',
    readMin: 14,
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
      <h3>① 为什么传统 TCP/IP 在大模型训练里彻底废了？</h3>
      <p>传统 TCP/IP 发一次梯度数据要走 <b>4 次内存拷贝 + CPU 中断</b>：<code>GPU 显存 → 主机用户态内存 → OS 内核态 Socket 缓冲区 → 网卡发送</code>，接收端再倒着拷贝 3 遍！400 Gbps 带宽下，光是 CPU 拷数据就全核 100% 跑死，延迟高达几百微秒。</p>
      <p><b>GPU Direct RDMA</b> 直接让网卡通过 PCIe/NVLink <b>绕过 CPU 和操作系统内核</b>，直接把本机 GPU 显存的数据点对点写进远端机器的 GPU 显存，<b>零拷贝 + 微秒级延迟</b>！</p>

      <h3>② InfiniBand vs RoCEv2（无损以太网 3 件套与死锁防坑）</h3>
      <ul>
        <li><b>InfiniBand（IB）</b>：原生基于信用的流控（Credit-based），接收方没空位发送方绝不发包，天生零丢包、性能稳，但价格贵且绑定 NVIDIA/Mellanox 生态。</li>
        <li><b>RoCEv2（以太网跑 RDMA）</b>：性价比极高，但 RDMA 对丢包极其敏感（0.1% 丢包就能让吞吐暴跌 80%！），交换机必须配齐 3 件套：
          <ol>
            <li><b>PFC（优先流控）</b>：接收缓冲区快满时发 Pause 帧喊上游停发，保证不丢包；</li>
            <li><b>ECN（显式拥塞通知）</b>：队列刚有点堵就打标记，通知发送端平滑降速——<b>必须让 ECN 阈值低于 PFC 阈值</b>，否则一触发全网 PFC Pause 帧连锁扩散，整个集群网络直接“PFC 死锁风暴”卡死！</li>
            <li><b>DSCP 优先级映射</b>：把 RoCE 训练流隔离进专属无损队列，与普通业务流量彻底隔离。</li>
          </ol>
        </li>
      </ul>

      <h3>③ Ring AllReduce vs Tree AllReduce（为什么超大规模集群要用 Tree？）</h3>
      <p>Ring AllReduce 带宽利用率接近 100%（总发送量 $2D$ 与卡数 $N$ 无关），但它的<b>延迟步数是 $2(N-1)$</b>——当集群扩到 1024 张卡、传小包数据时，绕环一圈走 2046 步的延迟太高了！<b>Tree AllReduce（双二叉树）</b>把延迟步数从 $O(N)$ 降到 <b>$O(\log N)$</b>（1024 卡只需 ~20 步），NCCL 会根据消息字节大小与节点数自动在 Ring 和 Tree 之间动态切换！</p>

      <h3>④ 五大 NCCL 集合通信原语对照表</h3>
      <table class="mini-table">
        <tr><th>原语</th><th>数据流向</th><th>对应并行场景</th></tr>
        <tr><td><b>All-Reduce</b></td><td>各卡数据求和，结果发给每张卡</td><td>DP 同步梯度、TP 汇总结果</td></tr>
        <tr><td><b>All-Gather</b></td><td>把各卡手里的一小片拼成完整一份给所有人</td><td>ZeRO-3 / FSDP 前向拉权重</td></tr>
        <tr><td><b>Reduce-Scatter</b></td><td>先求和，再按片切开每人只留自己那一片</td><td>ZeRO-2/3 反向规约分片梯度</td></tr>
        <tr><td><b>All-to-All</b></td><td>每卡给其他每卡发不同的专属数据包</td><td><b>MoE 专家并行（EP）</b>路由 Token</td></tr>
        <tr><td><b>P2P (Send/Recv)</b></td><td>相邻两张卡点对点传输</td><td>PP 流水线并行、PD 分离传 KV Cache</td></tr>
      </table>
    `
  });

  addTopic('mod6', {
    id: 'm6_t6',
    title: '深度精讲：K8s GPU 调度装箱、可观测高基数治理与多模态 Diffusion',
    subtitle: 'Bin-Packing 怎么消灭 GPU 碎片？高基数为什么会打爆监控库？扩散模型怎么画画？',
    source: 'GPU 调度 + 可观测 + 多模态深度专题',
    readMin: 12,
    html: `
      <h3>1. K8s GPU 调度 3 大核心机制（Volcano / Kueue）</h3>
      <ul>
        <li><b>All-or-Nothing（Gang Scheduling 成组调度）</b>：分布式训练要 8 张卡，如果集群只剩 6 张，绝对不能先占着 6 张干等（否则多个任务互相等死锁），必须凑齐 8 张才一次性发车！</li>
        <li><b>Bin-Packing（装箱算法）治碎片</b>：优先把新任务塞进<b>已经用了一部分的节点</b>（尽量塞满一台机器再开下一台），把整块空闲的 8 卡整机留给大训练任务；同时推行<b>显存规格对齐</b>（统一按 10GB 整数倍申请）。</li>
        <li><b>优先级抢占（Preemption）</b>：线上高优推理流量激增时，自动暂停/驱逐低优离线训练任务释放 GPU。</li>
      </ul>
      <h3>2. LLM 可观测性必防大坑：高基数（High-Cardinality）打爆监控库</h3>
      <p><b>错误做法</b>：把 <code>user_id</code>、<code>session_id</code> 或 <code>prompt_text</code> 直接放进 Prometheus 指标的 Label 里 → 100 万用户瞬间产生 100 万条时间序列，直接把 TSDB 监控库内存打爆！<br/>
      <b>正确做法（冷热分离）</b>：<b>低基数维度</b>（如 <code>model_name</code>、<code>env</code>、<code>status_code</code>）进 Prometheus 算 P95 延迟与告警；<b>高基数明细</b>（完整 Prompt/回答/逐 Token 时间戳/W3C <code>traceparent</code>）进 ClickHouse / Elastic / Langfuse 做 Trace 检索，并按 1%~10% 采样 + 100% 保留报错与慢请求！</p>
    `,
    deepHtml: `
      <h3>① 多模态 VLM 训练两步走 &amp; 扩散模型（Diffusion / DiT）深度原理</h3>
      <ul>
        <li><b>VLM（视觉语言模型）训练 2 阶段</b>：
          <ol>
            <li><b>特征对齐预训练</b>：冻结 ViT 视觉编码器和 LLM，只训练中间的线性投影层（Projector/MLP），用海量图文对让 LLM 听懂视觉 Token；</li>
            <li><b>视觉指令微调（SFT）</b>：放开投影层和 LLM（甚至解冻部分 ViT），用多轮看图问答、OCR、图表推理数据微调。</li>
          </ol>
        </li>
        <li><b>扩散模型（Stable Diffusion / FLUX / Sora）怎么从噪声里“雕”出高清图？</b>
          <pre>1. 压缩到 Latent 隐空间（VAE 编码器）：不在 1024×1024×3 像素空间硬算，压成 128×128×4（省 48 倍算力！）；
2. 前向加噪（训练准备）：给真实图片一步步加高斯噪声，直到彻底变成纯雪花噪声；
3. 反向去噪（UNet / DiT 预测噪声）：训练网络看着“噪声图 + 文本提示词向量”，预测这一步加了什么噪声并减掉；
4. Classifier-Free Guidance（CFG 引导）：推理时同时算“带提示词”和“无提示词”两次预测并放大差值，让画面死死贴合你的文字描述；
5. VAE 解码还原：走完 20~50 步去噪后，把干净 Latent 送进 VAE 解码器还原为 1024×1024 高清彩图！</pre>
        </li>
      </ul>
      <h3>② 面试追问：DiT（Diffusion Transformer，Sora/FLUX 核心）相比老版 UNet 强在哪？</h3>
      <p>传统 UNet 基于卷积神经网络（CNN），参数规模做大后效果很快遇天花板（Scaling 差）；<b>DiT 把去噪主干彻底换成纯 Transformer</b>，把隐空间切成 Patch 当 Token 处理，完美继承了大语言模型的 <b>Scaling Law</b>——只要堆参数和算力，画质和视频物理一致性就会持续暴涨！</p>
    `
  });
})();
