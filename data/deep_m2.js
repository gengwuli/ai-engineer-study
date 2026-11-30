// 模块 2 教科书级深度精读（全 5 节：训练数学 + LoRA/QLoRA + DPO/GRPO + 3D并行 + PPO/安全红队）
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

  attach('m2_t1', `
    <h3>① 底层数学直觉：交叉熵损失（Cross-Entropy Loss）与困惑度（PPL）</h3>
    <p>不管是万亿字预训练还是几万条 SFT，模型优化的数学公式都是同一个——<b>最小化下一个正确词的负对数似然</b>：</p>
    <pre>Loss = - (1 / T) Σ log P(y_t | y_&lt;t)

🌰 数值直觉：
• 模型给标准答案词打分 0.90 → Loss = -ln(0.90) = 0.105（几乎不罚）
• 模型给标准答案词打分 0.01 → Loss = -ln(0.01) = 4.605（重罚，产生巨大梯度！）
• 困惑度 PPL = exp(Loss)：如果 PPL = 5，直觉上等价于“模型在每个位置平均在 5 个等概率候选词里纠结”。</pre>

    <h3>② SFT 工程第一大坑：Loss Masking（只对回答算损失！）</h3>
    <pre># 一条 SFT 训练样本：[System + User Prompt] + [Assistant Response]
input_ids = [101, 205, 88, 99,   301, 412, 509, 2]
#            |-- Prompt 部分 --|  |-- Response 部分 --|
labels    = [-100, -100, -100, -100,  301, 412, 509, 2]
# PyTorch CrossEntropyLoss 默认 ignore_index = -100！
# 如果忘了把 Prompt 置为 -100，模型会浪费容量去背诵用户的提问方式，甚至学会复读问题！</pre>

    <h3>③ Scaling Laws（缩放定律）与 Chinchilla 黄金比例</h3>
    <ul>
      <li><b>Chinchilla 定律</b>：算力固定时，最优训练数据量大约是<b>模型参数量的 20 倍</b>（例如 70B 模型配 1.4T Token）。</li>
      <li><b>为什么 Llama-3 8B 喂了 15T Token（远超 20 倍，达到近 2000 倍）？</b>因为 Chinchilla 只优化了<b>训练成本</b>，没算<b>推理成本</b>！把 8B 小模型用海量数据“过训练（Over-training）”到极致，推理部署时一张消费卡就能跑，省下几十倍长期推理算力钱！</li>
    </ul>

    <h3>④ 面试官 3 连环深挖 Q&amp;A</h3>
    <p><b>Q1：SFT 数据是越多越好吗？多少条高质量数据通常就够了？</b><br/>
    答：绝对不是越多越好！LIMA 论文与工业界实践表明，<b>SFT 的核心是“激发”预训练阶段已学到的知识，而不是靠 SFT 灌输海量新知识</b>。几千到几万条去重、高多样性、无错误的高质量样本，效果远胜 100 万条低质爬虫问答；垃圾数据多了反而导致灾难性遗忘（通用能力暴跌）。</p>
    <p><b>Q2：训练中 Loss 突然飙升（Loss Spike）甚至变成 NaN 怎么办？</b><br/>
    答：常见原因：① 学习率过大或 Warmup 太短；② FP16 数值范围太小导致梯度溢出（<b>现代一律用 BF16</b>，指数位与 FP32 相同几乎不溢出）；③ 脏数据（超长重复乱码样本）。标准解法：加梯度裁剪（<code>grad_clip=1.0</code>）、切 BF16、跳过异常 Batch 并从最近 Checkpoint 回滚。</p>
    <p><b>Q3：为什么要做学习率衰减（Cosine Annealing）+ Warmup？</b><br/>
    答：刚开训时权重随机、梯度极不稳定，先用 Warmup 从 0 缓慢升到峰值学习率防炸掉；中后期用余弦退火慢慢把学习率降到峰值的 10%，让模型稳稳落进最优极小值谷底。</p>
  `, 13);

  attach('m2_t2', `
    <h3>① 完整手算：LoRA 到底省了多少参数和显存？</h3>
    <p>假设一个线性层权重矩阵 <code>W</code> 形状为 <code>4096 × 4096</code>（1677 万参数）：</p>
    <pre>• 全量微调：需要更新 4096 × 4096 = 16,777,216 个参数
• LoRA（设秩 r = 16）：
  矩阵 A: 4096 × 16 =  65,536 参数（高斯随机初始化）
  矩阵 B:   16 × 4096 = 65,536 参数（⚠️必须全零初始化！保证训练第 0 步 ΔW = B·A = 0，不破坏原模型！）
  合计仅需训练 131,072 参数 → 参数量直接压缩到原来的 0.78%（省 128 倍）！</pre>

    <h3>② LoRA 关键超参数工程选型（直接照着配 LLaMA-Factory）</h3>
    <table class="mini-table">
      <tr><th>超参数</th><th>作用与原理</th><th>实战推荐值</th></tr>
      <tr><td><b>r（秩 Rank）</b></td><td>低秩旁路的表达容量</td><td>风格/格式适配 <code>r=8~16</code>；复杂代码/专业领域 <code>r=32~64</code></td></tr>
      <tr><td><b>lora_alpha</b></td><td>缩放倍数，实际叠加权重为 <code>(alpha / r) · BA</code></td><td>通常设 <code>alpha = 2 × r</code>（如 r=16, alpha=32）</td></tr>
      <tr><td><b>target_modules</b></td><td>挂在哪些层上</td><td><b>强烈建议挂全线性层</b>（<code>q/k/v/o_proj + gate/up/down_proj</code>），效果逼近全量微调</td></tr>
      <tr><td><b>学习率 LR</b></td><td>LoRA 参数少、从零起步，LR 要比全量微调大 10 倍</td><td>全量微调约 <code>1e-5</code>；LoRA 通常用 <code>1e-4 ~ 2e-4</code></td></tr>
    </table>

    <h3>③ QLoRA 的 3 大核心黑科技（为什么 24G 显卡能训 14B？）</h3>
    <ol>
      <li><b>4-bit NormalFloat（NF4）</b>：大模型权重呈正态分布（大量挤在 0 附近）。NF4 按正态分位数划 16 个非均匀刻度，比均匀 INT4 精度高得多。</li>
      <li><b>双重量化（Double Quantization）</b>：分块量化会产生很多 FP32 缩放因子（scale），QLoRA 把这些 scale 本身再做一次 8-bit 量化，平均每参数再省 0.37 bit。</li>
      <li><b>分页优化器（Paged Optimizers）</b>：遇到特别长的句子导致显存瞬时尖峰时，自动把 Adam 优化器状态临时换出到 CPU 内存，算完再换回，彻底告别 OOM 崩溃！</li>
    </ol>

    <h3>④ 面试官 3 连环深挖 Q&amp;A</h3>
    <p><b>Q1：为什么 LoRA 里矩阵 A 用高斯初始化、矩阵 B 用全零初始化？反过来或全用零行不行？</b><br/>
    答：如果全用零，反向传播时梯度全为 0 彻底学不动（对称性破缺失败）；如果都随机初始化，第 0 步就会给原模型注入巨大随机噪声。<b>A 随机 + B 全零</b>既保证初始输出 <code>ΔW=0</code> 无损起步，又保证第一步反向传播时 B 能收到非零梯度立刻开训！</p>
    <p><b>Q2：QLoRA 训练时，前向计算是用 4-bit 直接算的吗？</b><br/>
    答：<b>不是！</b>4-bit 只是<b>存储格式</b>（省显存）。实际前向/反向矩阵乘时，会按层临时把 4-bit 权重反量化回 BF16 和输入做计算，算完立刻释放，所以 QLoRA 极省显存但训练速度比普通 LoRA 慢约 20%~30%。</p>
    <p><b>Q3：多租户场景下，怎么用一张卡同时服务 100 个客户的专属微调模型？</b><br/>
    答：<b>S-LoRA / vLLM Multi-LoRA 架构</b>！显存里只常驻 <b>1 份共享基座模型</b>，动态把不同客户几十 MB 的 LoRA 适配器按请求实时挂上去算（不合并回主权重），单卡轻松扛上百个定制模型！</p>
  `, 14);

  attach('m2_t3', `
    <h3>① DPO 数学推导直觉（5 秒看懂为什么不需要奖励模型！）</h3>
    <p>传统 RLHF 的最优策略与隐式奖励之间存在精确数学闭式解：<code>r(x, y) = β · log [ π_θ(y|x) / π_ref(y|x) ]</code>。DPO 作者把这条式子直接代回 Bradley-Terry 偏好损失函数，得到：</p>
    <pre>L_DPO = -log σ( β · log(π_θ(y_w|x) / π_ref(y_w|x))  -  β · log(π_θ(y_l|x) / π_ref(y_l|x)) )
• y_w = 好回答（Chosen），y_l = 差回答（Rejected）
• β（常取 0.1~0.5）：控制离参考模型 π_ref 不能偏太远！
• 直觉：拼命拉大“好回答相对参考模型的增幅”与“差回答相对增幅”的差距！</pre>
    <div class="callout warn"><b>DPO 实战隐藏坑</b>：DPO 是<b>离线（Off-policy）</b>算法，如果偏好数据集分布和当前 SFT 模型输出差太远，训练中可能出现“好回答和差回答的概率<b>一起下降</b>（只是差回答降得更快）”，导致模型整体变傻！解法：尽量用<b>当前 SFT 模型自己采样生成</b>的回答构造偏好对（Iterative DPO）。</div>

    <h3>② DeepSeek-R1 的 GRPO 算法逐行拆解</h3>
    <pre># GRPO（Group Relative Policy Optimization）核心流程：
1. 对一道数学/代码题 q，让当前模型一次采样 G 个完整回答（如 G = 16）：{o₁, o₂, ..., o_G}
2. 用规则验算每个回答的得分 r_i（例如：答案对 +1.0，符合 &lt;think&gt;...&lt;/think&gt; 格式 +0.1，否则 0）
3. 算出组内相对优势（完全不需要训练庞大的 Critic 价值网络！）：
      A_i = ( r_i - mean(r₁..r_G) ) / ( std(r₁..r_G) + 1e-8 )
4. 用类 PPO 裁剪目标 + KL 惩罚更新策略：
      高于组平均分的解法 → 提高生成概率；低于平均分的解法 → 降低概率！</pre>

    <h3>③ 为什么“过程奖励（PRM）”在 R1 里被放弃，改用“结果奖励（ORM）”？</h3>
    <ul>
      <li><b>PRM（给每一步思考打分）</b>：人工标注极其昂贵，且容易被模型钻空子（Reward Hacking：每步写得像模像样骗高分，最后答案算错）。</li>
      <li><b>可验证结果奖励（RLVR）</b>：数学题对错唯一、代码跑单元测试过不过唯一，<b>100% 客观、零作弊空间</b>，逼着模型自己进化出真正管用的长思维链和验算反射！</li>
    </ul>

    <h3>④ 面试官 3 连环深挖 Q&amp;A</h3>
    <p><b>Q1：DPO 和 GRPO / PPO 怎么选？</b><br/>
    答：通用对话风格、安全拒答、文案偏好这类<b>没有客观对错标准</b>的任务，首选 <b>DPO</b>（便宜、稳定）；数学、代码、SQL、工具调用这类<b>有明确自动验证器</b>的推理任务，首选 <b>GRPO（RLVR）</b>，能真正突破人类示范上限！</p>
    <p><b>Q2：为什么 DeepSeek-R1 蒸馏出来的小模型（如 R1-Distill-Qwen-7B）比 7B 自己直接跑纯 RL 强得多？</b><br/>
    答：小模型基座能力有限，靠自己纯 RL 探索很难“顿悟”出顶级解题范式；而用 671B 大模型跑完 RL 后生成的 80 万条高质量长思维链数据直接给 7B 做 SFT（蒸馏），相当于学霸把完整草稿纸和解题套路直接教给小学生，效果暴涨！</p>
  `, 14);

  attach('m2_t4', `
    <h3>① 显存四巨头与 ZeRO-1 / 2 / 3 精确账本对比</h3>
    <p>设模型参数量为 $\\Psi$（混合精度 FP16/BF16 + AdamW，静态显存合计 $16\\Psi$ 字节），分布式训练用 $N$ 张卡：</p>
    <table class="mini-table">
      <tr><th>策略</th><th>每卡静态显存</th><th>通信量（每步）</th><th>核心取舍</th></tr>
      <tr><td><b>传统 DP (DDP)</b></td><td><code>16Ψ</code>（每卡全存）</td><td><code>2Ψ</code>（All-Reduce）</td><td>最快，但单卡装不下大模型</td></tr>
      <tr><td><b>ZeRO-1</b></td><td><code>4Ψ + 12Ψ/N</code>（切优化器）</td><td><code>2Ψ</code>（几乎零额外通信！）</td><td><b>无痛白赚 4 倍显存，首选开启</b></td></tr>
      <tr><td><b>ZeRO-2</b></td><td><code>2Ψ + 14Ψ/N</code>（+切梯度）</td><td><code>2Ψ</code>（与 DDP 相同！）</td><td><b>性价比之王，多机标配</b></td></tr>
      <tr><td><b>ZeRO-3 / FSDP</b></td><td><code>16Ψ / N</code>（+切模型权重）</td><td><code>3Ψ</code>（多 50% All-Gather）</td><td>极致省显存，能训超大模型，吃网络带宽</td></tr>
    </table>

    <h3>② 激活值显存怎么省？Activation Checkpointing（梯度检查点）</h3>
    <p>反向传播必须用到前向每一层算出来的中间激活值，长序列 + 大 Batch 时激活显存轻松超过权重本身！<b>梯度检查点</b>只保留少数关键层的激活，其余层的激活扔掉，反向传播用到时<b>临时重新算一遍前向</b>——用 <b>+33% 计算时间</b> 换取 <b>显存直降 70%~80%</b>！</p>

    <h3>③ 1F1B 流水线并行（PP）与序列并行（SP / Context Parallelism）</h3>
    <ul>
      <li><b>PP 流水线气泡（Bubble）</b>：把一个大 Batch 切成 M 个微批次（Micro-batch），采用 <b>1F1B（跑 1 次前向紧接 1 次反向）</b> 调度，大幅压缩等待气泡并省激活显存（DeepSeek-V3 的 <b>DualPipe</b> 更是双向同时发车，把气泡压到近乎为 0！）。</li>
      <li><b>序列并行（SP / Ring Attention）</b>：训练 128K 超长上下文时，单卡连一条样本的激活都装不下，把序列长度 <code>N</code> 切分到多卡，每卡算局部 Attention 再环形传递 KV！</li>
    </ul>

    <h3>④ 万卡集群容错与 Checkpoint</h3>
    <p>10,000 张 GPU 集群平均每几小时就有一张卡硬件故障或光模块掉线！必须配 <b>异步 Checkpoint（先极快拷贝到主机内存 RAM，后台异步落盘对象存储，不阻塞 GPU 训练）</b> + 自动健康检测踢出坏节点并秒级重启恢复。</p>
  `, 13);

  addTopic('mod2', {
    id: 'm2_t5',
    title: '深度精讲：PPO 原理、Reward Hacking 与大模型安全红队',
    subtitle: 'KL 散度为什么是 RLHF 的救命稻草？如何做红队测试与防越狱？',
    source: '对齐与安全专题深度整理',
    readMin: 10,
    html: `
      <div class="analogy-box">
        <div class="ab-label">💡 10 秒类比：防止学生为了刷高分去“钻裁判漏洞”</div>
        如果你给模型设了“裁判打分越高奖励越大”，模型很快会发现裁判的漏洞（比如只要狂夸用户、写 1000 字排比句裁判就给满分），于是开始疯狂套模板——这叫 <b>Reward Hacking（奖励劫持）</b>或<b>模式崩坏</b>！
      </div>
      <h3>防 Reward Hacking 的 3 道工程防线</h3>
      <ol>
        <li><b>KL 散度惩罚（核心救命稻草）</b>：最终奖励 = <code>RM打分 - β · KL(当前策略 || 初始SFT模型)</code>。一旦模型为了刷分把语言习惯改得面目全非，KL 惩罚立刻暴增把它拽回来！</li>
        <li><b>多奖励模型集成 + 不确定性过滤</b>：同时用 2~3 个 RM 独立打分（如“有用性 RM”+“安全性 RM”），分歧大时降权。</li>
        <li><b>定期人工红队抽检</b>：专门抽查 RM 给出极高分的样本，排查是否名不副实。</li>
      </ol>
    `,
    deepHtml: `
      <h3>① PPO 目标函数深度拆解（为什么需要 Clip 裁剪？）</h3>
      <pre>L_PPO(θ) = E [ min( r_t(θ) · A_t,   clip(r_t(θ), 1-ε, 1+ε) · A_t ) ]
• r_t(θ) = π_new(a_t|s_t) / π_old(a_t|s_t)：新旧策略输出同一词元的概率比值
• A_t（Advantage 优势值，由 GAE 算得）：当前动作比预期平均分高了多少
• ε ≈ 0.2：强行把单步概率变动锁死在 [0.8, 1.2] 内！
  - 如果 A_t > 0（好动作），ratio 涨超过 1.2 就截断，防止过度自信导致策略崩盘；
  - 如果 A_t < 0（坏动作），ratio 跌破 0.8 就截断，防止一步把模型拍死。</pre>
      <h3>② 企业级红队测试（Red Teaming）与对抗攻防矩阵</h3>
      <table class="mini-table">
        <tr><th>攻击类型</th><th>真实手法</th><th>生产防御方案</th></tr>
        <tr><td><b>角色扮演/编码越狱</b></td><td>用 Base64/藏头诗/虚拟小说角色绕过关键词审核</td><td>安全对齐覆盖多语言/编码对抗样本 + 独立安全分类器（如 Llama Guard）</td></tr>
        <tr><td><b>间接 Prompt 注入</b></td><td>恶意指令藏在外部网页/邮件/RAG 文档里劫持 Agent</td><td>XML 隔离数据与指令 + 外部工具结果默认不可信 + 写操作人工确认</td></tr>
        <tr><td><b>隐私泄露（PII）</b></td><td>诱导套出训练语料里的真实姓名/卡号或他人会话上下文</td><td>网关层实时 PII 正则+NER 自动脱敏 + 严格租户数据隔离</td></tr>
      </table>
      <h3>③ 面试追问：安全对齐太严导致“过度拒答（Over-refusal）”怎么破？</h3>
      <p>例如用户问“怎么在 Linux 里 kill 掉一个进程”，过度对齐的模型看到“kill”直接拒答！解法：在安全微调集里混入大量<b>包含敏感词但意图完全合法的边界正样本</b>（如“kill 进程”“怎么写钓鱼邮件防范演练”），教模型结合上下文区分真实恶意与合法技术咨询。</p>
    `
  });
})();
