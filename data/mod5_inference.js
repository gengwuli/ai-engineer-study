window.AI_MODULES.push({
  id: 'mod5',
  icon: '⚡',
  title: '模块 5 · 推理加速、量化压缩、成本弹性与端侧部署',
  desc: '配彩色 PagedAttention/PD分离 SVG + 思维导图：小学生算术讲透量化提速、KV Cache 公式、投机采样与 CUDA 调优',
  tags: ['彩色SVG图解', '手算公式', 'LLM Infra'],
  mindmap: {
    root: '大模型推理架构与性能优化',
    branches: [
      { title: '1. 两阶段瓶颈', items: ['<b>Prefill</b>：并行算整段 Prompt → <b>算力受限</b> → 定 TTFT', '<b>Decode</b>：逐字接龙搬权重 → <b>显存带宽受限</b> → 定 TPOT'] },
      { title: '2. 推理引擎 5 大黑科技', items: ['<b>PagedAttention</b>：虚拟内存分页 0 碎片', '<b>Continuous Batching</b>：逐词动态插队', '<b>Prefix Caching</b>：链式哈希零拷贝复用', '<b>投机采样</b>：小猜大验 100% 无损', '<b>PD 分离</b>：Prefill/Decode 独立集群互不卡顿'] },
      { title: '3. 量化压缩全栈', items: ['<b>FP8</b>：H100 原生几乎无损', '<b>AWQ / GPTQ</b>：INT4 权重缩 1/4 → Decode 提速近 4 倍', '<b>端侧格式</b>：GGUF(Ollama) / ONNX / TensorRT'] },
      { title: '4. 成本与 CUDA 调优', items: ['<b>推理花费 = 训练的 5~20 倍</b>', '<b>算术强度 + 算子融合(Triton) + CUDA Graphs</b>'] }
    ]
  },
  topics: [
    {
      id: 'm5_t1',
      title: 'Prefill vs Decode 与 KV Cache 显存手算公式',
      subtitle: '为什么一个卡算力、一个卡显存带宽？',
      source: '《1-大模型推理加速_原创》+《Chris Fregly》Ch15-18',
      readMin: 5,
      html: `
        <div class="analogy-box">
          <div class="ab-label">💡 10 秒生活类比：厨师切菜 vs 卡车运货</div>
          • <b>Prefill（预填充）</b>：一次性把 1000 个词并行塞进 GPU，矩阵乘法极大，GPU 计算核全速狂飙（<b>算力受限</b>，决定多久蹦出第 1 个字 = <b>TTFT</b>）。<br/>
          • <b>Decode（逐字解码）</b>：每次只算 1 个新词，但每吐 1 个字都得把几十 GB 模型权重从显存（HBM）搬到计算核——计算核 95% 时间在干等货车运货（<b>显存带宽受限</b>，决定每秒吐几个字 = <b>TPOT</b>）！
        </div>

        <h3>KV Cache 显存精确计算公式（面试必考）</h3>
        <pre>单 Token KV Cache = 2 (K和V) × 层数(L) × KV头数(H_kv) × 头维度(d_head) × 精度字节(FP16=2)

🌰 实战代入 Llama-3 8B（L=32, H_kv=8 用了GQA, d_head=128, FP16=2）：
  单 Token = 2 × 32 × 8 × 128 × 2 = 131,072 字节 = 128 KB
  如果 100 个并发用户 × 每人 8K 上下文 = 100 × 8192 × 128 KB ≈ 100 GB 显存！</pre>
      `
    },
    {
      id: 'm5_t2',
      title: '图解 vLLM 五大黑科技：PagedAttention / Continuous Batching / Prefix Caching / 投机采样 / PD 分离',
      subtitle: '彩色 SVG 架构图 + 秒懂原理解析',
      source: '《1-大模型推理加速_原创》+《AI Engineering》Ch9',
      readMin: 7,
      html: `
        <h3>1. PD 分离与 KV 感知路由架构（彩色 SVG）</h3>
        <div class="svg-box">
          <svg viewBox="0 0 680 210" xmlns="http://www.w3.org/2000/svg">
            <rect x="12" y="74" width="106" height="52" rx="10" fill="#f8fafc" stroke="#0284c7" stroke-width="1.8"/>
            <text x="65" y="97" fill="#1e293b" font-size="11.5" text-anchor="middle" font-weight="bold">AI Gateway</text>
            <text x="65" y="114" fill="#64748b" font-size="9.5" text-anchor="middle">KV-Cache 感知路由</text>
            <path d="M118 100 L164 100" stroke="#0284c7" stroke-width="2"/>
            <rect x="164" y="24" width="190" height="150" rx="12" fill="#eff6ff" stroke="#0284c7" stroke-width="1.8"/>
            <text x="259" y="50" fill="#0284c7" font-size="13" text-anchor="middle" font-weight="bold">Prefill 节点池（吃算力）</text>
            <text x="259" y="76" fill="#1e293b" font-size="10.5" text-anchor="middle">• 专算 32K 超长 Prompt</text>
            <text x="259" y="98" fill="#1e293b" font-size="10.5" text-anchor="middle">• 命中 Prefix Cache 直接跳过</text>
            <text x="259" y="120" fill="#1e293b" font-size="10.5" text-anchor="middle">• 算出第 1 个字 + 整段 KV Cache</text>
            <text x="259" y="152" fill="#d97706" font-size="10.5" text-anchor="middle">保障极低 TTFT 首字延迟</text>
            <path d="M354 100 L452 100" stroke="#d97706" stroke-width="2.5"/>
            <text x="403" y="88" fill="#d97706" font-size="10.5" text-anchor="middle" font-weight="bold">RDMA / IB</text>
            <text x="403" y="116" fill="#334155" font-size="9.5" text-anchor="middle">直传 KV Cache</text>
            <rect x="452" y="24" width="214" height="150" rx="12" fill="#ecfdf5" stroke="#059669" stroke-width="1.8"/>
            <text x="559" y="50" fill="#059669" font-size="13" text-anchor="middle" font-weight="bold">Decode 节点池（吃带宽）</text>
            <text x="559" y="76" fill="#1e293b" font-size="10.5" text-anchor="middle">• PagedAttention 0 碎片显存</text>
            <text x="559" y="98" fill="#1e293b" font-size="10.5" text-anchor="middle">• Continuous Batching 逐词插队</text>
            <text x="559" y="120" fill="#1e293b" font-size="10.5" text-anchor="middle">• INT4/FP8 量化 + 投机采样</text>
            <text x="559" y="152" fill="#059669" font-size="10.5" text-anchor="middle">保障 20ms 丝滑吐字，绝不卡顿！</text>
          </svg>
        </div>

        <h3>2. 五大黑科技逐个秒懂</h3>
        <ul>
          <li><b>PagedAttention</b>：仿 OS 虚拟内存分页，把 KV Cache 切成一个个固定小 Block 零散存放 + 页表映射，消灭 60% 显存空洞碎片；显存满时支持 <code>Swap</code>（换出到 CPU）或 <code>Recompute</code>（丢弃后快速重算）。</li>
          <li><b>Continuous Batching</b>：每吐完 1 个词就回到调度器检查——谁吐出结束符立刻踢出，把排队新请求直接塞进空位，GPU 永不空转。</li>
          <li><b>Prefix Caching</b>：把前序 Token ID 按块做<b>链式哈希</b>（Key），Value 是物理显存 Block 地址。一字不差命中时直接指针复用（零拷贝！）。</li>
          <li><b>投机采样（Speculative Decoding）</b>：小模型飞快连猜 5 个词 → 大模型 <b>1 次前向并行验算 5 个词</b>（因为搬运权重时间算 1 个和算 5 个一样！）→ 猜对全收下，1 次耗时白赚多词且 <b>100% 无损</b>。</li>
          <li><b>PD 分离</b>：防止突然进来一个 32K 长文档做 Prefill（独占算力 2 秒）把同卡正在流畅吐字的 50 个用户全部卡死！</li>
        </ul>
      `
    },
    {
      id: 'm5_t3',
      title: '量化为什么直接让吐字提速 4 倍？+ 端侧部署格式',
      subtitle: '一道小学生算术题看穿 FP16 → INT4 的暴力加速',
      source: '《模型量化压缩全栈_原创》+《边缘端侧部署_原创》',
      readMin: 5,
      html: `
        <h3>1. 算一笔秒懂的账（70B 模型，显存带宽 2000 GB/s）</h3>
        <pre>• FP16（每参数 2 字节）：权重 140 GB → 每吐 1 字搬运耗时 140/2000 = 70ms   → 14 字/秒
• INT4（每参数 0.5 字节）：权重  35 GB → 每吐 1 字搬运耗时  35/2000 = 17.5ms → 57 字/秒（近 4 倍！）</pre>
        <h3>2. 常见量化算法与端侧格式</h3>
        <table class="mini-table">
          <tr><th>名称</th><th>核心特点</th></tr>
          <tr><td><b>FP8</b></td><td>H100/Blackwell 原生硬件加速，几乎 0 掉点，云端大厂首选</td></tr>
          <tr><td><b>AWQ</b></td><td>激活感知量化：只保护 1% 最关键的显著权重通道不被压坏，INT4 下精度极高</td></tr>
          <tr><td><b>PTQ vs QAT</b></td><td>PTQ 训练后几分钟直接压（AWQ/GPTQ）；QAT 训练中模拟误差，精度最高但贵</td></tr>
          <tr><td><b>GGUF / ONNX / TRT</b></td><td>GGUF（Ollama/Mac 本地跑）；ONNX（跨硬件）；TensorRT Engine（N 卡极限压榨）</td></tr>
        </table>
      `
    },
    {
      id: 'm5_t4',
      title: '推理降本 4 大杠杆 + GPU/CUDA 性能调优（Chris Fregly）',
      subtitle: '训练是一次性买断，推理是无限续费（占总成本 80%+）',
      source: '《推理成本与弹性_原创》+《Chris Fregly》Ch1-14',
      readMin: 4,
      html: `
        <ul>
          <li><b>模型路由（Routing）</b>：80% 简单问题给便宜小模型，仅 20% 难题给旗舰模型，账单立砍 70%。</li>
          <li><b>Goodput（有效吞吐）</b>：不是盲目把 GPU 跑满，而是在满足 SLA（如 TTFT &lt; 500ms, TPOT &lt; 50ms）前提下的最大并发。</li>
          <li><b>算子融合（Kernel Fusion / Triton / torch.compile）</b>：把多个连续小计算合并成 1 个 GPU Kernel，避免中间结果反复写回慢速 HBM 显存。</li>
          <li><b>CUDA Graphs</b>：把一整串小 Kernel 启动录制下来一次性下发，消除 CPU 逐个发射的调度延迟。</li>
        </ul>
      `
    }
  ]
});
