window.AI_FLASHCARDS = [
  {
    id: 'FC-01',
    cat: 'Transformer',
    q: 'Q 和 K 在注意力公式里看起来是对称的，为什么 KV Cache 里只缓存 K 和 V，不缓存 Q？',
    a: '因为 Decode 阶段每次只计算<b>当前最新 1 个词</b>对前面所有词的注意力，只需要用到<b>当前词的 q_new</b>，历史词的 Q 永远不会再被用到；而历史所有词的 K 和 V 每一步都要拿出来和 q_new 做点积和加权求和，所以只缓存 K 和 V。'
  },
  {
    id: 'FC-02',
    cat: 'Transformer',
    q: '注意力计算中 Softmax(QKᵀ / √d_k) 为什么要除以 √d_k？',
    a: '当向量维度 d_k 很大时，Q 和 K 点积的方差会放大到 d_k 倍，导致输入 Softmax 的数值极大或极小，把 Softmax 推入梯度接近 0 的饱和区，引发训练<b>梯度消失</b>。除以 √d_k 可将方差拉回 1，保持梯度稳定。'
  },
  {
    id: 'FC-03',
    cat: 'Transformer',
    q: 'GQA（分组查询注意力）相比 MHA 和 MQA 有什么优势？主要优化训练还是推理？',
    a: 'MHA 每个头都有独立 K/V，KV Cache 显存极大；MQA 所有头共享 1 组 K/V，省显存但掉效果；GQA 让多个 Q 头分组共享 K/V，在<b>几乎不掉精度</b>的前提下大幅压缩 KV Cache 显存与带宽开销。<b>主要优化推理阶段（Decode 显存和速度）</b>。'
  },
  {
    id: 'FC-04',
    cat: 'Transformer',
    q: 'FlashAttention 并没有减少计算量（FLOPs），为什么能实现大幅加速？',
    a: '传统 Attention 需要把 N×N 的注意力矩阵反复写入/读出慢速的 GPU HBM 显存（IO 瓶颈）。FlashAttention 通过<b>分块（Tiling）+ 在线增量 Softmax</b>，把中间计算全部留在极高速的片上 SRAM 里完成，大幅减少 HBM 读写次数，从而实现显著加速和省显存。'
  },
  {
    id: 'FC-05',
    cat: 'Transformer',
    q: 'MoE（混合专家架构，如 DeepSeek-V3）的核心优势是什么？',
    a: '把稠密 FFN 拆成大量小专家（如 256 个），每个 Token 经由 Router 只激活 Top-K 个（如 8 个）专家参与计算。从而把<b>总参数量（知识容量）和单次计算量（推理速度/成本）解耦</b>：671B 总参，每次只激活 37B。'
  },
  {
    id: 'FC-06',
    cat: '训练与对齐',
    q: 'SFT（监督微调）和 RL（强化学习）的本质区别是什么？为什么缺一不可？',
    a: '<b>SFT 是模仿学习（照着标准答案抄）</b>，只有正样本，负责教格式、教指令遵循、<b>保下限</b>，但上限被人类标注员锁死。<br/><b>RL 是试错学习（自己答、靠奖惩优化）</b>，引入正负反馈和自我探索，负责对齐人类偏好、防幻觉、涌现长推理，<b>拔上限</b>。先 SFT 打底，再 RL 拔高。'
  },
  {
    id: 'FC-07',
    cat: '训练与对齐',
    q: 'LoRA 和 QLoRA 的原理是什么？为什么 LoRA 推理时零额外延迟？',
    a: 'LoRA 冻结原权重 W，旁路训练两个极小低秩矩阵 A 和 B（ΔW = B·A，参数不到 1%）；推理部署前可直接把 <code>W + BA</code> 合并成一个矩阵，故<b>零推理延迟</b>。QLoRA 在此基础上把冻结的基座 W 用 4-bit NF4 分块量化进显存，让单张消费卡也能微调大模型。'
  },
  {
    id: 'FC-08',
    cat: '训练与对齐',
    q: 'DPO 相比传统 RLHF（PPO）有什么优势？DeepSeek-R1 的 GRPO 又改进了什么？',
    a: '传统 RLHF 需要单独训练 Reward Model + 维护 4 个模型，显存爆炸且难调。<br/><b>DPO</b> 直接砍掉 Reward Model，用参考模型概率偏移直接优化好/差回答，省显存又稳定。<br/><b>GRPO</b> 砍掉 PPO 的 Critic 价值网络，对同一题采样一组回答用组内平均分作基线，配合数学/代码<b>自动规则验证奖励</b>，低成本逼出长思维链推理能力。'
  },
  {
    id: 'FC-09',
    cat: '训练与对齐',
    q: '7B 模型全量混合精度（FP16 + AdamW）训练，静态显存至少需要多少 GB？',
    a: '每参数约 16 字节：FP16 权重（2B）+ FP16 梯度（2B）+ AdamW 优化器状态（FP32 主权重 4B + 一阶动量 4B + 二阶动量 4B = 12B）。7B × 16 ≈ <b>112 GB</b>（还不含激活值），单张 80G A100 装不下，必须用 LoRA/QLoRA 或 ZeRO/FSDP。'
  },
  {
    id: 'FC-10',
    cat: 'RAG',
    q: '企业级 RAG 为什么必须做“BM25 + 向量”混合检索？怎么合并两路结果？',
    a: '向量检索擅长语义相近，但对<b>精确专有名词、订单号、错误码 E401</b> 容易漏召；BM25 擅长字面精确匹配（TF 饱和 + IDF 稀有词加权 + 长度归一化）。生产环境两路并行跑，用 <b>RRF（倒数排名融合）</b> <code>Σ 1/(60+rank)</code> 合并——只看名次不看量纲，零参数且极快。'
  },
  {
    id: 'FC-11',
    cat: 'RAG',
    q: 'Reranker 也消耗 GPU，怎么降低重排序的延迟和成本？',
    a: '1）混合检索只截断 <b>Top-15~20</b> 打包成 1 个 Batch 进 GPU；2）选用轻量 Reranker（如 bge-reranker-v2-m3）+ FP16/ONNX 加速，20 条仅 20~50ms；3）<b>置信度短路</b>：Top-1 断层领先时跳过 Rerank；4）初期直接调云端 Rerank API；5）仅在极高并发重复 FAQ 场景才考虑加语义缓存。'
  },
  {
    id: 'FC-12',
    cat: 'RAG',
    q: '什么场景下应该加“语义缓存”，什么场景下坚决不要加？',
    a: '<b>不要加</b>：中小流量、企业内部低 QPS、强个性化多轮对话——语义缓存存在“北京 vs 上海”高相似度误命中风险与文档更新缓存失效的运维成本，ROI 为负。<br/><b>值得加</b>：高并发 C 端标准化 FAQ（重复率 30%+），且必须设 <b>0.95+ 高阈值 + 关键实体/权限硬过滤</b>。'
  },
  {
    id: 'FC-13',
    cat: 'RAG',
    q: '为什么不能直接把整份 200 页文档塞进超长上下文，而还要用 RAG？',
    a: '1）<b>太贵</b>：每次提问重复烧几十万 Token；2）<b>太慢</b>：超长 Prefill 导致 TTFT 首字延迟飙升；3）<b>Lost in the Middle</b>：塞入大量无关噪声会稀释注意力，反而降低准确率；4）RAG 天然支持按权限过滤和精准溯源引用。'
  },
  {
    id: 'FC-14',
    cat: 'RAG',
    q: '向量数据库（如 Milvus / Redis Vector）里 HNSW 索引为什么搜百万向量只要几毫秒？',
    a: 'HNSW（分层可导航小世界图）类似“高铁 → 地铁 → 步行”：顶层节点稀疏、连线跨度大，几步就能跳过大片无关区域；逐层下降精细搜索，将复杂度从暴力扫描 O(N) 降到 <b>O(log N)</b>。'
  },
  {
    id: 'FC-15',
    cat: 'Agent',
    q: 'Workflow（固定工作流）和 Agent（自主智能体）的区别是什么？怎么选？',
    a: 'Workflow 的执行路径由工程师提前写死（确定性强、可控、便宜）；Agent 由 LLM 在循环中自主决定下一步调什么工具、何时结束（灵活，适合开放复杂任务，但不可控、易烧钱）。<b>工程铁律：能用确定性 Workflow 解决的，绝不上自由循环 Agent！</b>'
  },
  {
    id: 'FC-16',
    cat: 'Agent',
    q: 'Agent 在生产环境最常见的 4 种翻车模式及防御手段？',
    a: '1）<b>死循环烧钱</b> → 加 <code>max_steps</code> 硬上限与预算熔断；2）<b>工具过多挑花眼</b> → 工具分级路由 + 精简清晰的描述；3）<b>幻觉造参数删库</b> → Pydantic 强校验 + 高危写操作强制 <b>Human-in-the-loop</b> 人工审批；4）<b>执行恶意代码</b> → 严格 Docker/微虚拟机沙箱隔离。'
  },
  {
    id: 'FC-17',
    cat: 'Agent',
    q: 'Function Calling、MCP 协议和 A2A 协议分别解决什么问题？',
    a: '<b>Function Calling</b> 是单次请求中 LLM 告诉代码“我要调哪个函数及参数”的底层能力；<br/><b>MCP（Model Context Protocol）</b> 是“AI 界的 USB-C”，标准化 Agent 与外部<b>工具/数据源</b>的连接，一次封装到处复用；<br/><b>A2A（Agent-to-Agent）</b> 标准化<b>多个独立 Agent 之间</b>的发现（Agent Card）与跨服务协作。'
  },
  {
    id: 'FC-18',
    cat: 'Agent',
    q: '为什么生产环境推荐用 LangGraph 而不是老版 LangChain AgentExecutor？',
    a: '老版 AgentExecutor 是黑盒循环，难以精细控制状态、分支和中断；<b>LangGraph</b> 将 Agent 建模为显式的<b>有环状态图（State + Node + Conditional Edge）</b>，原生支持循环反思重试、状态持久化（Checkpointer）、流式输出和 Human-in-the-loop 断点恢复。'
  },
  {
    id: 'FC-19',
    cat: '推理与Infra',
    q: '为什么说大模型推理中 Prefill 是算力受限，Decode 是显存带宽受限？',
    a: 'Prefill 一次性并行算几千个 Token，矩阵乘计算密度极高，能打满 GPU Tensor Core（Compute-bound，定 TTFT）；Decode 每步只算 1 个 Token，却必须把整个几十 GB 权重从 HBM 搬到计算核，95% 时间在等数据搬运（Memory-bandwidth-bound，定 TPOT）。'
  },
  {
    id: 'FC-20',
    cat: '推理与Infra',
    q: '为什么量化（FP16 → INT4）能让 Decode 吐字速度直接翻倍甚至近 4 倍？',
    a: '因为 Decode 瓶颈在于把模型权重从显存搬运到计算单元的时间。INT4 把权重体积压成 FP16 的 1/4（如 70B 从 140GB 降到 35GB），显存带宽不变的情况下，每生成一个 Token 的数据搬运时间直接缩到 1/4，吐字速度大幅飙升。'
  },
  {
    id: 'FC-21',
    cat: '推理与Infra',
    q: '解释 vLLM 的 PagedAttention、Continuous Batching 和 Prefix Caching？',
    a: '<b>PagedAttention</b>：仿 OS 虚拟内存分页，将 KV Cache 切块零散存放 + 页表映射，消灭 60% 显存碎片。<br/><b>Continuous Batching</b>：按每生成 1 个词（Iteration 级）动态踢出已结束请求并插入新请求，消灭木桶效应。<br/><b>Prefix Caching</b>：对相同前缀 Token 块做链式哈希（或 Radix Tree），零拷贝复用已算好的 KV Cache 块，跳过重复 Prefill。'
  },
  {
    id: 'FC-22',
    cat: '推理与Infra',
    q: '什么是 PD 分离架构（Prefill-Decode Disaggregation）？为什么大厂标配它？',
    a: '同卡混跑时，突然进来一个 32K 长文档做 Prefill（独占算力 2 秒），会把同卡正在 20ms 流畅吐字的 50 个 Decode 用户全部卡死。PD 分离把集群拆成专门算 Prefill 的节点池和专门做 Decode 的节点池，算完通过 RDMA 传 KV Cache，TTFT 和 TPOT 互不干扰。'
  },
  {
    id: 'FC-23',
    cat: '推理与Infra',
    q: '投机采样（Speculative Decoding）怎么一次并行验算多个词，且保证无损？',
    a: 'Decode 时搬运一次权重算 1 个词和算 5 个词耗时几乎相同。小模型飞快猜出 5 个词后，拼一起送进大模型做 <b>1 次前向并行验算</b>，按拒绝采样数学准则收下所有猜对的词并纠正第一个错词——1 次大模型耗时白赚多个词，输出分布 100% 等价无损。'
  },
  {
    id: 'FC-24',
    cat: '推理与Infra',
    q: 'TP、PP、DP、ZeRO/FSDP 分别怎么切分？各自对网络有什么要求？',
    a: '<b>TP（张量并行）</b>切单层矩阵，通信最重，必须限制在<b>机内 NVLink</b>；<b>PP（流水线并行）</b>按层切，P2P 通信轻适合跨机；<b>DP（数据并行）</b>复制多份模型切数据，All-Reduce 同步梯度；<b>ZeRO/FSDP</b> 把 DP 中冗余的优化器/梯度/权重分片到各卡，按需 All-Gather 拉取，极大省显存。'
  },
  {
    id: 'FC-25',
    cat: '推理与Infra',
    q: 'GPU 切分方案 MIG、MPS、vGPU 有什么区别？',
    a: '<b>MIG</b> 是硬件级物理隔离（显存+算力+故障全隔离，多租户生产首选）；<b>MPS</b> 是软件级算力共享，无显存硬隔离（单租户提利用率）；<b>vGPU / cGPU</b> 是驱动/容器级时间片与显存限额切分（K8s 中小模型混部灵活）。'
  },
  {
    id: 'FC-26',
    cat: '推理与Infra',
    q: 'RDMA（InfiniBand / RoCE）为什么比传统 TCP/IP 快得多？',
    a: '传统 TCP/IP 数据要经过操作系统内核协议栈多次内存拷贝和 CPU 中断；<b>RDMA 绕过内核和 CPU</b>，网卡直接点对点读写远端 GPU 显存（GPU Direct RDMA），实现零拷贝和微秒级超低延迟。'
  },
  {
    id: 'FC-27',
    cat: '评估与架构',
    q: '用 LLM-as-a-Judge（AI 裁判）评估系统时，有哪些常见偏见？怎么防？',
    a: '1）<b>位置偏见</b>：A/B 调换顺序测两次；2）<b>长度偏见</b>：Rubric 明确惩罚废话；3）<b>自恋偏见</b>：跨家族模型当裁判；4）<b>打分波动</b>：改用 Pass/Fail 二分类或成对比较，要求先写理由（CoT），并定期用 50 条人工标注校准裁判一致性。'
  },
  {
    id: 'FC-28',
    cat: '评估与架构',
    q: '生产级 AI 系统的“输入/输出护栏（Guardrails）”分别拦什么？',
    a: '<b>输入护栏</b>：拦截 Prompt 注入/越狱攻击、违禁词，自动脱敏用户 PII 隐私（手机号/身份证/银行卡）。<br/><b>输出护栏</b>：校验 JSON Schema 合法性、检测事实幻觉、拦截违规输出，不通过则触发自动重试或返回安全兜底话术。'
  },
  {
    id: 'FC-29',
    cat: 'Agent',
    q: 'Context Engineering 的四层结构是什么？为什么“Workspace 用于工作，Context 用于思考”？',
    a: '四层为：<b>Stable（系统规则，命中缓存）、Session（会话进展）、Retrieved（检索知识）、Ephemeral（临时工具大结果）</b>。把大文件、长日志和代码放持久化 <b>Workspace</b> 按需读取，只把摘要和路径放进 Context，可防止上下文污染（Context Pollution）和窗口爆炸。'
  },
  {
    id: 'FC-30',
    cat: 'Agent',
    q: 'Memory、Session 和 State 在 Agent 系统里有什么本质区别？',
    a: '<b>State</b> 属于单次任务 Run（存当前步数、中间变量、Checkpoint 断点）；<b>Session</b> 属于一次连续对话（存多轮消息历史）；<b>Memory</b> 是跨会话长期持久化记忆（语义/情景/程序性记忆），需要处理冲突更新、过期淘汰与防投毒。'
  },
  {
    id: 'FC-31',
    cat: 'Agent',
    q: 'Agent 写操作工具为什么要做“幂等性（Idempotency）”和“服务端参数校验”？',
    a: '大模型在网络超时或重试循环中可能重复触发同一个写工具（如发邮件、扣款、建工单），必须用 <code>idempotency_key</code> 保证多次调用只生效一次；同时永远不可轻信模型生成的参数，必须在服务端做类型、越权（AuthZ）和业务边界校验。'
  },
  {
    id: 'FC-32',
    cat: 'Agent',
    q: '彻底区分 Agent Skills、RAG、MCP 和 A2A 各自解决什么问题？',
    a: '<b>RAG</b> 查静态事实文档；<b>Skills</b>（<code>SKILL.md</code> + 渐进披露）封装可复用的 SOP 流程与脚本；<b>MCP</b> 标准化 Agent 连接外部工具与数据源；<b>A2A</b> 标准化多个独立 Agent 之间的发现与跨服务异步协作。'
  },
  {
    id: 'FC-33',
    cat: 'Agent',
    q: '评估一个 Agent 系统不能只看最终结果，应该从哪 6 个维度做 Eval？',
    a: '1）<b>Outcome</b>（最终任务成败）；2）<b>Tool Selection</b>（工具选对没）；3）<b>Tool Argument</b>（参数传对没）；4）<b>Trajectory</b>（轨迹有无死循环/绕远路）；5）<b>Retrieval</b>（检索准不准）；6）<b>Safety</b>（抗注入与越权底线）。'
  },
  {
    id: 'FC-34',
    cat: 'Agent',
    q: '高并发智能客服里，“意图识别”为什么不直接全交给大模型，而是用漏斗架构？',
    a: '全走大模型贵且慢（首字 1~2 秒）。大厂采用<b>三层漏斗</b>：先过 <b>规则/正则</b>（1ms 处理明确指令）→ 再过 <b>BERT/语义向量轻量分类</b>（15ms 拦截 80% 高置信常见意图）→ 仅把低置信度或复杂多意图交给 <b>LLM 精准识别与槽位抽取</b>。'
  },
  {
    id: 'FC-35',
    cat: '评估与架构',
    q: '为什么说“用户隐式反馈”往往比显式点赞（👍/👎）更有价值？',
    a: '线上极少有用户主动点踩/点赞，样本稀疏且有偏；但<b>用户复制回答（强正反馈）</b>、<b>立刻改写问题重问（强负反馈）</b>、<b>手动修改 AI 生成的文案/代码（天然高质量 Chosen/Rejected 偏好对）</b>覆盖几乎 100% 真实流量，是构建数据飞轮的核心原料。'
  },
  {
    id: 'FC-36',
    cat: '推理与Infra',
    q: '写出大模型推理中单 Token 的 KV Cache 显存占用公式？',
    a: '<code>2 (K和V) × 层数(L) × KV头数(H_kv) × 头维度(d_head) × 精度字节数(FP16=2)</code>。例如 Llama-3 8B（L=32, H_kv=8, d_head=128, FP16）单 Token 占 128 KB，100 并发 × 8K 上下文即需 ~100 GB 显存。'
  }
];
