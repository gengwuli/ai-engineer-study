window.AI_MODULES.push({
  id: 'mod6',
  icon: '🏗️',
  title: '模块 6 · AI Infra 集群、评估体系与生产级架构',
  desc: '配生产 6 层架构 SVG + 思维导图：LLM-as-a-Judge 防偏见、GPU 池化(MIG/MPS)、RDMA/NCCL 网络、可观测与多模态',
  tags: ['生产架构SVG', '交互思维导图', '大厂Infra'],
  mindmap: {
    root: '生产级 AI 架构与底层 Infra',
    branches: [
      { title: '1. 科学评估体系', items: ['<b>Golden Dataset</b>：50~200 条真实业务难例做回归', '<b>LLM-as-a-Judge</b>：防位置/长度/自恋偏见 + Pass/Fail 二分类'] },
      { title: '2. 生产 6 层防线', items: ['<b>输入护栏</b>（防注入+PII脱敏）→ <b>网关路由</b> → <b>Context</b> → <b>推理</b> → <b>输出护栏</b> → <b>隐式反馈飞轮</b>'] },
      { title: '3. GPU 池化调度', items: ['<b>MIG</b>：硬件物理硬隔离（多租户首选）', '<b>MPS / vGPU</b>：软共享与容器显存切分（显存是硬约束）'] },
      { title: '4. 高性能网络与观测', items: ['<b>NVLink(900GB/s)</b> &gt; <b>RDMA IB/RoCE(零拷贝绕过CPU)</b> &gt; TCP', '<b>Tracing</b>：父子 Span 树 + Token 成本追踪；<b>VLM</b>：ViT+MLP+LLM'] }
    ]
  },
  topics: [
    {
      id: 'm6_t1',
      title: 'AI 系统怎么科学评估？（LLM-as-a-Judge 防偏见实战）',
      subtitle: '告别“肉眼测 3 条感觉挺好”，搭建大厂回归评测流水线',
      source: '《AI Engineering》第 3–4 章',
      readMin: 5,
      html: `
        <div class="analogy-box">
          <div class="ab-label">💡 为什么不能靠“肉眼测 3 条”？</div>
          大模型改一句 Prompt，可能修好了 A 问题却把 B 问题搞崩了。大厂标配：攒 <b>50~200 条真实难例（Golden Dataset）</b>，每次上线前用更强的大模型当裁判（LLM-as-a-Judge）自动跑一遍打分，指标不降反升才放行！
        </div>
        <h3>AI 裁判的 4 大经典偏见与防坑方案</h3>
        <table class="mini-table">
          <tr><th>偏见</th><th>现象</th><th>工程解法</th></tr>
          <tr><td><b>位置偏见</b></td><td>对比 A 和 B 时天然偏爱排第一的</td><td>把 A/B 顺序对调测两次，结论不一致判平局</td></tr>
          <tr><td><b>长度偏见</b></td><td>天然觉得废话多、字数长的更好</td><td>在评分 Rubric 里明确写“冗余啰嗦直接扣分”</td></tr>
          <tr><td><b>自恋偏见</b></td><td>GPT 给 GPT 自己打分偏高</td><td>跨家族交叉当裁判（如用 Claude/Gemini 评 GPT）</td></tr>
          <tr><td><b>打分飘忽</b></td><td>打 1~10 分今天 7 分明天 9 分</td><td>改用<b>二分类 Pass/Fail</b> + 要求先写理由(CoT) + 定期人工抽检 50 条校准</td></tr>
        </table>
      `
    },
    {
      id: 'm6_t2',
      title: '生产级 AI 工程 6 层全景架构与用户反馈飞轮',
      subtitle: '彩色 SVG 一次看懂大厂 AI 系统怎么从 Demo 演进到高可用上线',
      source: '《AI Engineering》第 10 章',
      readMin: 5,
      html: `
        <div class="svg-box">
          <svg viewBox="0 0 680 250" xmlns="http://www.w3.org/2000/svg">
            <rect x="20" y="10" width="640" height="32" rx="8" fill="#2b1224" stroke="#fb7185" stroke-width="1.5"/>
            <text x="340" y="31" fill="#fb7185" font-size="12" text-anchor="middle" font-weight="bold">1. 输入护栏 Input Guardrails（拦截 Prompt 注入 / 违禁词 / 脱敏手机号身份证 PII）</text>
            <rect x="20" y="50" width="640" height="32" rx="8" fill="#2d2009" stroke="#fbbf24" stroke-width="1.5"/>
            <text x="340" y="71" fill="#fbbf24" font-size="12" text-anchor="middle" font-weight="bold">2. AI 网关 &amp; 路由 Router（限流 / 计费 / 降级 / 简单题走小模型省 70% 钱）</text>
            <rect x="20" y="90" width="640" height="32" rx="8" fill="#0f2942" stroke="#38bdf8" stroke-width="1.5"/>
            <text x="340" y="111" fill="#38bdf8" font-size="12" text-anchor="middle" font-weight="bold">3. 上下文增强 Context（RAG 混合检索 / 长期记忆 / Agent 工具调用）</text>
            <rect x="20" y="130" width="640" height="32" rx="8" fill="#172554" stroke="#a78bfa" stroke-width="1.5"/>
            <text x="340" y="151" fill="#c4b5fd" font-size="12" text-anchor="middle" font-weight="bold">4. 模型推理引擎 Inference（云 API / 自建 vLLM / SGLang PD 分离集群）</text>
            <rect x="20" y="170" width="640" height="32" rx="8" fill="#2b1224" stroke="#fb7185" stroke-width="1.5"/>
            <text x="340" y="191" fill="#fb7185" font-size="12" text-anchor="middle" font-weight="bold">5. 输出护栏 Output Guardrails（校验 JSON / 查幻觉 / 拦违规 → 失败自动重试或兜底）</text>
            <rect x="20" y="210" width="640" height="32" rx="8" fill="#0f2f24" stroke="#34d399" stroke-width="1.5"/>
            <text x="340" y="231" fill="#34d399" font-size="12" text-anchor="middle" font-weight="bold">6. 可观测 Trace &amp; 隐式反馈飞轮（复制=赞 / 重问=踩 / 手动修改=天然微调偏好对！）</text>
          </svg>
        </div>
        <div class="callout tip"><b>演进铁律</b>：绝不要第一天就把 6 层全堆满！正确顺序永远是：<b>先跑通简单 Prompt → 建评估集 → 加 RAG/护栏 → 流量大了再加路由和复杂 Agent</b>。</div>
      `
    },
    {
      id: 'm6_t3',
      title: 'GPU 资源池化（MIG / MPS / vGPU）与高性能网络（RDMA / NCCL）',
      subtitle: '如何切分 80G 显卡不浪费？千卡集群为什么不用普通 TCP/IP？',
      source: '《4-GPU资源池化》+《高性能网络 RDMA/NCCL/IB》',
      readMin: 6,
      html: `
        <h3>1. GPU 切分 3 种方案对比</h3>
        <table class="mini-table">
          <tr><th>方案</th><th>隔离程度</th><th>一句话选型</th></tr>
          <tr><td><b>MIG</b></td><td>硬件物理硬隔离（显存+算力+故障全隔离）</td><td>一张 H100 硬切最多 7 块小卡，<b>多租户生产首选</b></td></tr>
          <tr><td><b>MPS</b></td><td>软件共享 SM 算力，无显存硬隔离</td><td>单租户可信任务提升利用率，防不住互相 OOM</td></tr>
          <tr><td><b>vGPU / HAMi</b></td><td>容器/驱动级按显存（如 0.25 卡）切分</td><td>K8s 集群中小模型推理与开发测试混部最灵活</td></tr>
        </table>
        <h3>2. 三层网络金字塔（记住速度量级！）</h3>
        <ul>
          <li><b>机内 NVLink（900 GB/s）</b>：专扛通信最重的 <b>TP（张量并行）</b>。</li>
          <li><b>机间 InfiniBand / RoCEv2 + RDMA（400Gbps ≈ 50 GB/s）</b>：<b>绕过操作系统内核和 CPU</b>，网卡直接点对点读写远端 GPU 显存（零拷贝、微秒延迟），专扛 DP/PP/EP 和 PD 分离传 KV Cache！</li>
          <li><b>传统 TCP/IP</b>：要经过内核多次内存拷贝 + CPU 中断，大模型训练绝不用。</li>
        </ul>
      `
    },
    {
      id: 'm6_t4',
      title: '大模型可观测性（Tracing）与多模态架构（ViT / CLIP / VLM）',
      subtitle: '怎么排查 Agent 线上慢贵错？大模型是怎么“看懂图片”的？',
      source: '《5-大模型可观测_原创》+《多模态架构_原创》',
      readMin: 4,
      html: `
        <h3>1. LLM 可观测性（Tracing &amp; Span）</h3>
        <p>一次 Agent 请求可能触发 1 次改写 + 2 次检索 + 3 次工具 + 2 次大模型生成，必须用 <b>Trace（整次请求）+ 父子 Span 树（每一步的输入输出、耗时、Token 成本、报错）</b> 记录（开源工具：Langfuse / Arize Phoenix），才能 1 分钟定位“到底哪一步慢了/答错了”。</p>
        <h3>2. 大模型怎么“看懂图片”？（VLM 三段式架构）</h3>
        <pre>图片 → 切 16×16 小块送入 ViT 视觉编码器 → 经由投影器(MLP)转成“视觉 Token”
     → 和你的文字 Token 拼在一起送进 LLM 大脑 → 生成回答！</pre>
        <p><b>CLIP</b> 则是用海量图文对做对比学习，把“图片向量”和“文字向量”对齐到同一个空间，从而实现“输入一句话搜图片”。</p>
      `
    }
  ]
});
