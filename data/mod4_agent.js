window.AI_MODULES.push({
  id: 'mod4',
  icon: '🤖',
  title: '模块 4 · AI Agent 实战全集（飞书 V2 迭代版 + Agent 手册）',
  desc: '配彩色 Agent 架构 SVG + 思维导图：从零讲透 Context 工程、Loop、Memory/Harness、Skills/MCP/A2A、意图识别与上线',
  tags: ['飞书18万字精讲', 'SVG架构图', '交互思维导图'],
  mindmap: {
    root: 'AI Agent 工程全栈（2026 V2）',
    branches: [
      { title: '1. 核心大脑与循环', items: ['<b>五大元素</b>：Goal + Observation + State + Action + Stop', '<b>4 大模式</b>：ReAct / Router / Orchestrator-Worker / Reflection', '<b>工程十原则</b>：能写死代码就不让模型猜'] },
      { title: '2. Context & Memory', items: ['<b>四层 Context</b>：Stable / Session / Retrieved / Ephemeral', '<b>三者区分</b>：State(单次任务) / Session(对话) / Memory(跨会话)', '<b>铁律</b>：Workspace 用于工作，Context 用于思考'] },
      { title: '3. 工具与协议栈', items: ['<b>Tool 红线</b>：读写隔离 + 服务端校验 + 幂等性 + 人工审批', '<b>四协议分工</b>：RAG(文档) / Skill(SOP) / MCP(工具) / A2A(跨Agent)'] },
      { title: '4. 评估、安全与上线', items: ['<b>6 维 Eval</b>：Outcome / Tool / Args / Trajectory / Retrieval / Safety', '<b>意图识别漏斗</b>：规则(1ms) → 小模型(15ms) → LLM 兜底', '<b>生产基建</b>：四层超时 + 断路器 + Kill Switch'] }
    ]
  },
  topics: [
    {
      id: 'm4_t1',
      title: 'Agent 到底是什么？五大元素 + 架构全景图 + 十条铁律',
      subtitle: '用“请一位能干活的实习生”10 秒看懂 Agent 与 Chatbot 的区别',
      source: '飞书 V2 第 1 篇 + 附录 B +《3-Agent开发》',
      readMin: 6,
      html: `
        <div class="analogy-box">
          <div class="ab-label">💡 10 秒生活类比：只会动嘴的军师 vs 能亲自办事的助理</div>
          • <b>Chatbot（ChatGPT）</b>= 军师：你问“明天去上海怎么订票”，它只给你打字出主意，票还得你自己订。<br/>
          • <b>Workflow（工作流）</b>= 流水线工人：步骤 1→2→3 代码写死，一步都不能变，稳且便宜。<br/>
          • <b>Agent（智能体）</b>= 靠谱助理：给它目标“帮我订明天去上海最便宜的早班机并邮件通知老板”，它自己决定先查航班 API → 发现早上没票自动改查高铁 → 遇到付钱弹出审批让你点确认 → 订完发邮件汇报！
        </div>

        <h3>Agent 核心运行闭环（彩色架构图）</h3>
        <div class="svg-box">
          <svg viewBox="0 0 680 220" xmlns="http://www.w3.org/2000/svg">
            <rect x="14" y="72" width="100" height="50" rx="10" fill="#1e293b" stroke="#38bdf8" stroke-width="1.8"/>
            <text x="64" y="95" fill="#e2e8f0" font-size="12" text-anchor="middle" font-weight="bold">用户目标</text>
            <text x="64" y="112" fill="#94a3b8" font-size="10" text-anchor="middle">(Goal)</text>
            <path d="M114 97 L156 97" stroke="#38bdf8" stroke-width="2"/>
            <rect x="156" y="55" width="160" height="84" rx="12" fill="#172554" stroke="#a78bfa" stroke-width="2"/>
            <text x="236" y="82" fill="#c4b5fd" font-size="13" text-anchor="middle" font-weight="bold">LLM 规划大脑</text>
            <text x="236" y="102" fill="#e2e8f0" font-size="10.5" text-anchor="middle">读取四层 Context + State</text>
            <text x="236" y="120" fill="#94a3b8" font-size="10" text-anchor="middle">决定：调工具 or 结束输出</text>
            <path d="M316 82 L370 82" stroke="#fbbf24" stroke-width="2"/>
            <rect x="370" y="16" width="136" height="54" rx="10" fill="#2d2009" stroke="#fbbf24" stroke-width="1.8"/>
            <text x="438" y="40" fill="#fbbf24" font-size="12" text-anchor="middle" font-weight="bold">Tools / MCP 工具</text>
            <text x="438" y="58" fill="#cbd5e1" font-size="10" text-anchor="middle">校验 + 幂等 + 写审批</text>
            <rect x="370" y="94" width="136" height="54" rx="10" fill="#0f2f24" stroke="#34d399" stroke-width="1.8"/>
            <text x="438" y="118" fill="#34d399" font-size="12" text-anchor="middle" font-weight="bold">Workspace &amp; 记忆</text>
            <text x="438" y="136" fill="#cbd5e1" font-size="10" text-anchor="middle">文件沙箱 + RAG + DB</text>
            <path d="M506 43 L548 43 L548 186 L236 186 L236 139" stroke="#34d399" stroke-width="1.8" stroke-dasharray="5,3" fill="none"/>
            <text x="392" y="178" fill="#34d399" font-size="11" text-anchor="middle">Observation 观察结果回传（触发压缩 / 重复检测 / max_steps 熔断）</text>
            <path d="M506 121 L548 121" stroke="#34d399" stroke-width="1.8"/>
            <rect x="564" y="68" width="102" height="54" rx="10" fill="#2b1224" stroke="#fb7185" stroke-width="1.8"/>
            <text x="615" y="92" fill="#fb7185" font-size="12" text-anchor="middle" font-weight="bold">最终交付</text>
            <text x="615" y="110" fill="#cbd5e1" font-size="10" text-anchor="middle">Stop Condition</text>
          </svg>
        </div>

        <h3>飞书 V2 总结的《Agent 工程十条原则》（面试直接引用！）</h3>
        <ol>
          <li><b>先做最简单的闭环，再加智能</b>。</li>
          <li><b>能用确定性代码解决的，不强迫模型决定</b>。</li>
          <li>Context 放<b>当前真正需要的信息</b>，不放系统拥有的所有信息。</li>
          <li>Tool 是<b>安全边界</b>，必须做参数校验、权限、超时和幂等（Idempotency）。</li>
          <li>长期任务必须有 State、Checkpoint、Cancel 和 Resume。</li>
          <li><b>Workspace 用于工作，Context 用于思考</b>。</li>
          <li>单 Agent 能做，就先别急着 Multi-Agent。</li>
          <li>外部网页、文件、Tool Result 默认全是<b>不可信输入</b>（防间接注入）。</li>
          <li>没有 Eval 和 Trace，就不知道系统到底有没有变好。</li>
          <li>真正高级的 Agent 不是“自由度最大”，而是在<b>可控边界内可靠完成任务</b>。</li>
        </ol>
      `
    },
    {
      id: 'm4_t2',
      title: 'Context Engineering 四层架构与 Tools 幂等防坑实战',
      subtitle: '为什么工具返回 1 万字日志会把 Agent 搞傻？怎么防重复扣款？',
      source: '飞书 V2 第 3–5 篇',
      readMin: 6,
      html: `
        <h3>1. 四层 Context 架构（别把所有东西全塞进上下文！）</h3>
        <ul>
          <li><b>Stable Context</b>：长期不变的系统指令与规范 → 放最前面以命中 <b>Prompt Caching</b>（省 50%~90% 费用）。</li>
          <li><b>Session Context</b>：当前对话历史与任务进展。</li>
          <li><b>Retrieved Context</b>：动态查回来的 RAG 知识/长期记忆。</li>
          <li><b>Ephemeral Context</b>：本步刚返回的工具原始结果——<b>最容易引发“上下文污染（Context Pollution）”</b>！</li>
        </ul>
        <div class="callout tip"><b>处理大工具结果的 3 招</b>：<code>Summarize</code>（压缩摘要）、<code>Offload</code>（把 5 万行日志存成 Workspace 文件，只把 3 行摘要 + 文件路径放进 Context）、<code>Drop</code>（过期的中间工具输出直接丢弃）。</div>

        <h3>2. Tools 设计 4 条保命红线（真实踩坑总结）</h3>
        <ol>
          <li><b>Read / Write 读写隔离</b>：查订单、查文档（只读）可直接执行；删数据、发邮件、退款（写操作）必须分级拦截并走人工确认。</li>
          <li><b>服务端参数校验</b>：绝对不要相信大模型生成的 JSON 参数！模型可能幻觉出别人的 <code>user_id</code>，必须在后端代码层强制校验权限与字段类型。</li>
          <li><b>幂等性（Idempotency）</b>：如果调用“发邮件/退款”接口超时，模型可能会自动重试 3 次！必须给每次写意图分配唯一 <code>idempotency_key</code>，保证重试 10 次也只真正扣款 1 次！</li>
          <li><b>错误分类返回</b>：网络抖动由代码自动静默重试；如果是“参数缺必填项/无权限”，要把清晰报错返回给模型，让它在下一轮自己修正。</li>
        </ol>
      `
    },
    {
      id: 'm4_t3',
      title: 'Memory vs Session vs State + Workspace / Sandbox / Harness',
      subtitle: '彻底分清 3 个最容易混的词，以及沙箱隔离怎么保命',
      source: '飞书 V2 第 6 & 8 篇',
      readMin: 5,
      html: `
        <table class="mini-table">
          <tr><th>概念</th><th>生命周期</th><th>大白话例子</th></tr>
          <tr><td><b>State（状态）</b></td><td>单次任务 Run</td><td>“当前执行到第 3 步，正在等老板审批转账”（支持 Checkpoint 断点续传）</td></tr>
          <tr><td><b>Session（会话）</b></td><td>一次聊天窗口</td><td>你和它这 20 分钟里的 15 轮来回对话记录</td></tr>
          <tr><td><b>Memory（长期记忆）</b></td><td>跨月/跨会话</td><td>“该用户喜欢简洁回答、常用 Python、上个月搬到了上海”</td></tr>
        </table>
        <h3>Memory 四种类型与常见坑</h3>
        <ul>
          <li><b>Working</b>（当前任务工作台）、<b>Semantic</b>（用户偏好与事实）、<b>Episodic</b>（过往成功/失败经历）、<b>Procedural</b>（沉淀下来的 SOP 技巧）。</li>
          <li><b>记忆冲突与投毒</b>：用户去年住北京今年搬上海，记忆必须带时间戳支持覆盖更新；同时警惕恶意网页诱导 Agent 把错误指令写入长期记忆（Memory Poisoning）。</li>
        </ul>
        <h3>Workspace + Sandbox + Agent Harness</h3>
        <ul>
          <li><b>Workspace</b>：持久化的工作文件夹（放代码、大表格、中间产物），让模型按需读写，不污染 Context。</li>
          <li><b>Sandbox（沙箱）</b>：跑代码的 Docker / 微虚拟机，严格限制<b>出网白名单（Network Egress）</b>，并且<b>绝不把生产 API Key / 数据库密码放进沙箱环境变量</b>！</li>
          <li><b>Agent Harness</b>：把 Model + Context + Loop + Tools + Sandbox + Checkpoint + Tracing 打包成的企业级可靠运行时底座。</li>
        </ul>
      `
    },
    {
      id: 'm4_t4',
      title: '彻底分清 RAG / Skills / MCP / A2A + 2026 主流框架选型',
      subtitle: '一张表秒懂当下最火的 4 个协议，面试官问必满分',
      source: '飞书 V2 第 9–13 篇',
      readMin: 6,
      html: `
        <div class="analogy-box">
          <div class="ab-label">💡 10 秒生活类比：给新入职员工配齐 4 样装备</div>
          • <b>RAG</b> = 公司资料柜（查静态规章制度、事实文档）；<br/>
          • <b>Agent Skills（<code>SKILL.md</code>）</b> = 岗位操作手册 SOP（教你“做周报必须先查哪 3 个表、按什么模板写”，平时只看标题，需要时才展开读 = <b>Progressive Disclosure 渐进披露</b>）；<br/>
          • <b>MCP 协议</b> = 统一 USB-C 充电口（把 GitHub、数据库、飞书都做成标准插口，任何 Agent 插上就能调工具）；<br/>
          • <b>A2A 1.0 协议</b> = 跨部门微信群（让“旅行规划 Agent”能发现并委托外部“航司订票 Agent”干活）。
        </div>

        <table class="mini-table">
          <tr><th>2026 主流框架</th><th>核心定位与强项</th></tr>
          <tr><td><b>LangGraph</b></td><td>显式有环状态图（State+Node+Edge）+ Durable 断点持久化，企业复杂流程与审批流首选</td></tr>
          <tr><td><b>OpenAI Agents SDK</b></td><td>极简轻量，内置 Handoff 交接、Guardrails、Tracing、Session 与 Sandbox Agents</td></tr>
          <tr><td><b>Google ADK 2.0</b></td><td>原生支持 A2A 协议、Live 实时低延迟语音多模态流与企业编排</td></tr>
          <tr><td><b>Microsoft Agent Framework</b></td><td>强调企业级 Agent Harness、治理与长任务编排</td></tr>
        </table>
      `
    },
    {
      id: 'm4_t5',
      title: 'Multi-Agent 协作、Human-in-the-loop 与 Coding / Voice Agent',
      subtitle: '什么时候才用多智能体？审批流 Pause/Resume 怎么设计？',
      source: '飞书 V2 第 12 / 14 / 15 / 16 篇',
      readMin: 5,
      html: `
        <h3>1. Multi-Agent 四种主流协作模式（单 Agent 够用千万别拆！）</h3>
        <ul>
          <li><b>Manager + Agent-as-Tool</b>：主管把子 Agent 当工具调，主控权集中，最稳！</li>
          <li><b>Handoff（交接）</b>：客服分诊 Agent 判断后，直接把对话控制权移交给退款专员 Agent。</li>
          <li><b>Supervisor（主管调度）</b>：主管按状态决定下一步派谁干、何时收尾。</li>
          <li><b>Parallel Workers</b>：把大调研拆成 5 个独立子任务并发跑，最后汇总。</li>
        </ul>
        <h3>2. Human-in-the-loop（可编辑人工审批）</h3>
        <p>遇到发邮件/改数据库等高危动作 → 触发 <b>Pause 暂停并存 Checkpoint</b> → 前端通过 <b>SSE / AG-UI 协议</b>弹出审批卡片，清晰列出“即将修改哪 3 行数据” → 允许人工<b>批准 / 直接修改参数后批准 / 拒绝并说明原因</b> → <b>Resume 恢复执行</b>。</p>
        <h3>3. Realtime 语音 &amp; Coding Agent 亮点</h3>
        <ul>
          <li><b>Realtime 语音</b>：核心是 &lt;500ms 延迟预算 + <b>Barge-in（用户随时插话立刻打断播报）</b>。</li>
          <li><b>Browser Agent</b>：优先读 <b>DOM / 无障碍树（A11y Tree）</b>而非盲点截图坐标，更准更省 Token。</li>
          <li><b>Coding Agent 闭环</b>：仓库搜索 → 方案规划 → 局部 Diff 编辑 → 沙箱跑单元测试 → 看报错自修 → Diff Review。</li>
        </ul>
      `
    },
    {
      id: 'm4_t6',
      title: 'Agent 6 维评估、8 步排障法与生产上线 Checklist',
      subtitle: '把 Demo 变成高可用线上服务的终极工程清单',
      source: '飞书 V2 第 17–20 篇',
      readMin: 5,
      html: `
        <h3>1. Agent 评估 6 维度</h3>
        <p>① <b>Outcome</b>（任务成了没） ② <b>Tool Selection</b>（工具选对没） ③ <b>Tool Argument</b>（参数准不准） ④ <b>Trajectory</b>（有没有绕远路/死循环） ⑤ <b>Retrieval</b>（RAG 查得准不准） ⑥ <b>Safety</b>（防注入越权）。</p>
        <h3>2. 线上 Agent 翻车 8 步排障顺序</h3>
        <pre>① 查 Correlation ID 全链路 Trace → ② 查路由分错没 → ③ 查 Context 是否污染/超窗
→ ④ 查模型原始输出与采样参数 → ⑤ 查 Tool 选型与传参校验 → ⑥ 查外部 API 返回与超时
→ ⑦ 查状态机/重试/Stop 条件 → ⑧ 用 Replay 复现并把该 Bad Case 加入回归 Eval 集！</pre>
        <h3>3. 上线必配 4 件套</h3>
        <ul>
          <li><b>Run 状态机 + DB 持久化</b>：<code>queued → running → waiting_approval → succeeded / failed / cancelled</code>。</li>
          <li><b>四层 Timeout</b>：单次 LLM 超时、单个 Tool 超时、单步超限、整次 Run 总超时。</li>
          <li><b>预算熔断 + Circuit Breaker 断路器 + 模型降级路由</b>。</li>
          <li><b>Kill Switch（紧急一键熔断开关）</b>：发现线上 Agent 异常批量发消息时 1 秒止血！</li>
        </ul>
      `
    },
    {
      id: 'm4_t7',
      title: '意图识别（Intent Recognition）与三层漏斗实战',
      subtitle: '高并发智能客服为什么不能全交给大模型？',
      source: '飞书《赠送：Agent手册》补充篇（第 1–7 章）',
      readMin: 4,
      html: `
        <h3>意图（Intent）+ 槽位（Slot）</h3>
        <p>用户说“帮我查下昨天买的那双鞋到哪了” → 识别出意图 <code>query_logistics</code>，抽取出槽位 <code>item="鞋", time="昨天"</code>；如果缺必填槽位（如 <code>order_id</code>），系统自动追问用户补齐。</p>
        <h3>大厂高并发“三层漏斗架构”</h3>
        <pre>用户提问
  ↓ 第 1 层：规则 / 正则 / 快捷按钮（耗时 1ms，拦截 20% 明确指令）
  ↓ 第 2 层：轻量 BERT / 向量分类模型（耗时 15ms，拦截 65% 常见标准意图）
  ↓ 第 3 层：LLM 结构化路由（耗时 800ms，专攻剩余 15% 复杂多意图与长尾难句）</pre>
        <div class="callout tip"><b>效果</b>：相比 100% 走大模型，平均延迟从 1 秒压到 <b>50ms</b>，API 成本直降 <b>80%</b>！</div>
      `
    }
  ]
});
