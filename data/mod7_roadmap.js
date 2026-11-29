window.AI_MODULES.push({
  id: 'mod7',
  icon: '🎯',
  title: '模块 7 · 7 天转行路线、简历项目 STAR 模板与资料地图',
  desc: '把所有知识转化为 2 个高含金量简历项目 + 7 天冲刺节奏 + 资料全景索引',
  tags: ['简历包装', '7天计划', '求职必看'],
  mindmap: {
    root: '7 天转行通关路线与简历包装',
    branches: [
      { title: 'Day 1-3（应用基本功）', items: ['Prompt 结构化输出 + 记忆', '混合检索 RAG (BM25+向量+RRF+Rerank) + 引用'] },
      { title: 'Day 4-6（Agent & Infra）', items: ['LangGraph 有环状态机 + Agentic RAG', '手写 MCP Server + 掌握推理加速/PD分离'] },
      { title: 'Day 7（收官面试）', items: ['SFT/QLoRA/DPO/DeepSeek-R1 原理速通', '2 个 STAR 量化简历项目 + 刷完 36 闪卡'] }
    ]
  },
  topics: [
    {
      id: 'm7_t1',
      title: '2 个直接能写进简历的王牌项目 STAR 模板',
      subtitle: '严格对齐 2026 AI 应用工程师最高频招聘 JD',
      source: '博学谷第 9 期 `1-49/1-50` + 实战提纯',
      readMin: 4,
      html: `
        <h3>项目一：企业级 Agentic RAG 智能知识库问答系统</h3>
        <ul>
          <li><b>架构亮点</b>：多格式文档解析（PDF/MD/表格）→ 父子文档语义切片 → <b>向量 + BM25 并行混合检索 + RRF 融合 + 轻量 Rerank</b> → 基于 <b>LangGraph</b> 实现 Query 改写、检索相关性自检与降级重搜。</li>
          <li><b>可量化简历话术</b>：
            <ul>
              <li>“构建 100 条真实业务评估集（Golden Dataset），基于 LLM-as-a-Judge 自动化回归评测，混合检索 + Rerank 将 Top-3 召回率从 68% 提升至 <b>89%</b>，回答忠实度（防幻觉）达 <b>94%</b>。”</li>
              <li>“通过 Top-15 截断 + Batch 并发 + 置信度短路策略，将检索与重排 P95 延迟控制在 <b>120ms</b> 以内。”</li>
            </ul>
          </li>
        </ul>
        <h3>项目二：基于 LangGraph + MCP 协议的多工具企业智能助手</h3>
        <ul>
          <li><b>架构亮点</b>：采用 <b>LangGraph 有环状态机</b>（意图路由 → 工具执行 → Reflection 自检重试，设置 <code>max_steps</code> 预算熔断）；按 <b>MCP 标准协议</b>手写自定义工具 Server（解耦业务 API 与 Agent 主体）；高危写操作接入 <b>Human-in-the-loop</b> 人工确认与 Pydantic 参数强校验。</li>
          <li><b>可量化简历话术</b>：
            <ul>
              <li>“基于 MCP 协议统一封装 6 个内部业务工具（知识库/SQL/工单），实现工具热插拔与权限隔离，新工具接入成本降低 70%。”</li>
              <li>“引入全链路 Span 可观测性与分层模型路由（简单意图走小模型），单次任务平均 Token 成本降低 <b>55%</b>，任务端到端成功率提升至 <b>91%</b>。”</li>
            </ul>
          </li>
        </ul>
      `
    },
    {
      id: 'm7_t2',
      title: '7 天转行冲刺节奏表（手机复习 + 电脑实战）',
      subtitle: '通勤用本 App 刷模块和闪卡，回家 1 小时跑代码',
      source: '定制 7 天无视频计划',
      readMin: 3,
      html: `
        <table class="mini-table">
          <tr><th>天数</th><th>手机刷本 App</th><th>电脑动手任务</th></tr>
          <tr><td><b>Day 1</b></td><td>模块 1（Transformer）+ 模块 3.1（Prompt）</td><td>跑通 <code>day01/demo.py</code> 结构化输出 + 记忆</td></tr>
          <tr><td><b>Day 2</b></td><td>模块 3.2~3.3（RAG/BM25/RRF/Rerank）</td><td>写通切片 + Embedding + 向量检索实验</td></tr>
          <tr><td><b>Day 3</b></td><td>模块 3.4（RAG 评估）+ 刷 RAG 闪卡</td><td>完成混合检索 + 带引用 RAG Pipeline</td></tr>
          <tr><td><b>Day 4</b></td><td>模块 4 前半（Agent 范式 + LangGraph）</td><td>写通带条件边与重试循环的 LangGraph</td></tr>
          <tr><td><b>Day 5</b></td><td>模块 4 后半（飞书 V2 + Agent 手册 + MCP）</td><td>升级 Agentic RAG + 跑 10 题自动评估</td></tr>
          <tr><td><b>Day 6</b></td><td>模块 5（推理加速/量化/PD分离）</td><td>手写 1 个自定义 MCP Server 并接入 Agent</td></tr>
          <tr><td><b>Day 7</b></td><td>模块 2（SFT/RL/R1）+ 模块 6 + 刷完闪卡</td><td>按模块 7.1 定稿简历 + 模拟面试 1 轮</td></tr>
        </table>
      `
    },
    {
      id: 'm7_t3',
      title: '本 App 已整合的全部原始资料清单',
      subtitle: '你买/下载的每一份资料都已经融进来了',
      source: '全量资料汇总',
      readMin: 2,
      html: `
        <ul>
          <li>📘 <b>《图解大模型：生成式AI原理与实战》</b>（409 页）：Transformer 内部机制、SFT/QLoRA/DPO、图解 DeepSeek-R1 + <b>完整 200 道面试题库</b>（见底部「面试刷题」Tab）。</li>
          <li>📗 <b>Chip Huyen《AI Engineering》</b>（535 页原版 / 1125 页中英对照）：LLM-as-a-Judge 评估、防御性 Prompt、RAG &amp; Agents、微调决策与显存账本、生产级 6 层架构与用户反馈飞轮。</li>
          <li>📙 <b>Chris Fregly《AI Systems Performance Engineering》</b>（1061 页）：GPU/CUDA 性能调优、Goodput、算术强度、算子融合、CUDA Graphs、PD 分离与大规模推理优化。</li>
          <li>📕 <b>《AI Infra 资料库全集》</b>（12 份原创深度 PDF）：推理加速、RAG、Agent 开发、GPU 资源池化与调度、大模型可观测、分布式训练、多模态架构、安全与对齐、推理成本与弹性、模型量化压缩、边缘端侧部署、高性能网络（RDMA/NCCL/IB）。</li>
          <li>📒 <b>飞书专栏资料</b>：《大模型Agent实战从0-1笔记：万字详解【迭代版V2】》+《Agent手册》（全部汇总在模块 4）。</li>
        </ul>
      `
    }
  ]
});
