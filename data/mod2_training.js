window.AI_MODULES.push({
  id: 'mod2',
  icon: '🏋️',
  title: '模块 2 · 模型训练、SFT/QLoRA、RL 对齐与分布式训练',
  desc: '配原书 5 张高清彩图 + 思维导图：大白话讲透训练循环、SFT vs RL、LoRA/QLoRA、DPO、DeepSeek-R1 与 3D 并行',
  tags: ['原书5张彩图', 'DeepSeek-R1', '显存账本'],
  mindmap: {
    root: '大模型训练与对齐全栈',
    branches: [
      { title: '1. 训练三步走', items: ['<b>预训练</b>：读完图书馆（学知识、只会续写）', '<b>SFT</b>：照着范文抄（听指令、保下限）', '<b>RL 对齐</b>：自己答让裁判打分（避坑、拔上限）'] },
      { title: '2. 高效微调 PEFT', items: ['<b>LoRA</b>：冻结主干 + 训 1% 低秩旁路，合并零延迟', '<b>QLoRA</b>：4-bit NF4 量化基座 + LoRA，单卡可训'] },
      { title: '3. 强化学习演进', items: ['<b>RLHF (PPO)</b>：需训独立奖励模型，贵且易崩', '<b>DPO</b>：砍掉奖励模型，用参考模型概率差直接优化', '<b>DeepSeek-R1 (GRPO)</b>：组内对比 + 自动规则验算涌现思考'] },
      { title: '4. 分布式训练', items: ['<b>DP / ZeRO / FSDP</b>：切数据 + 分片消冗余', '<b>TP</b> 机内 NVLink 切矩阵；<b>PP</b> 跨机切层；<b>EP</b> 切 MoE 专家'] }
    ]
  },
  topics: [
    {
      id: 'm2_t1',
      title: '模型训练底层原理 + 三步走（Pre-training → SFT → RL）',
      subtitle: '用“蒙眼学射箭”和“培养医生”彻底秒懂训练与 SFT/RL 区别',
      source: '《图解大模型》第 12 章（含原书图 12-3）',
      readMin: 6,
      html: `
        <div class="analogy-box">
          <div class="ab-label">💡 10 秒类比：拧几十亿个旋钮 + 蒙眼学射箭</div>
          训练模型就是在重复 4 步死循环：<br/>
          1. <b>前向传播</b>：按当前旋钮位置射出一箭（猜下一个词）；<br/>
          2. <b>算 Loss</b>：看离靶心（标准答案）偏了多远；<br/>
          3. <b>反向传播</b>：顺着网络倒推算账，查出每个旋钮该往左还是往右拧（梯度）；<br/>
          4. <b>优化器更新</b>：真正把旋钮拧一小格（步长=学习率）。重复几百万次就变聪明了！
        </div>

        <div class="fig-box">
          <img src="./images/fig_3steps_train.jpg" alt="LLM 训练三步走图解" loading="lazy" />
          <div class="fig-cap">📌 原书图 12-3（点击放大）：从未训练架构 → 预训练基座模型 → 监督微调（SFT）→ 偏好调优（RL 对齐）。</div>
        </div>

        <h3>面试 Top 5 高频题：SFT 和 RL 的本质区别？</h3>
        <table class="mini-table">
          <tr><th>对比维度</th><th>SFT（监督微调）</th><th>RL（强化学习：PPO / DPO / GRPO）</th></tr>
          <tr><td><b>大白话类比</b></td><td><b>照着范文抄</b>（模仿学习）</td><td><b>自己写完让裁判打分</b>（试错探索）</td></tr>
          <tr><td><b>喂什么数据</b></td><td><code>(问题, 唯一标准答案)</code>，只有正样本</td><td><code>(问题, 好答案 vs 差答案)</code> 或数学/代码对错规则</td></tr>
          <tr><td><b>决定什么</b></td><td>教听指令、守 JSON 格式，<b>保下限</b></td><td>教安全拒答、少胡说、长思维链推理，<b>拔上限</b></td></tr>
          <tr><td><b>为什么缺一不可</b></td><td>只靠 SFT：没负反馈防错，且智商上限被人类标注员锁死</td><td>只靠 RL：一开始连好好说话都不会，瞎蒙全是 0 分，效率极低</td></tr>
        </table>
      `
    },
    {
      id: 'm2_t2',
      title: 'LoRA 与 QLoRA 图解 + 7B 模型显存账本（面试手算题）',
      subtitle: '为什么 80G A100 都装不下 7B 全量训练？QLoRA 怎么用 24G 卡搞定？',
      source: '《图解大模型》第 12 章（含原书图 12-13 & 12-17）+《AI Engineering》Ch7',
      readMin: 6,
      html: `
        <div class="analogy-box">
          <div class="ab-label">💡 10 秒类比：不在原版精装书上涂改，而是贴“透明便利贴”</div>
          全量微调要把 70 亿个参数全改一遍，显存炸裂还容易忘掉常识。<br/>
          <b>LoRA</b> 把原书（权重 W）封膜冻住不动，只在旁边贴两张极薄的便利贴（低秩矩阵 A 和 B，参数量不到 1%），只训练这两张便利贴！训练完还能把 <code>W + BA</code> 合并，<b>推理速度 0 损耗</b>！
        </div>

        <div class="fig-box">
          <img src="./images/fig_lora.jpg" alt="LoRA 低秩分解图解" loading="lazy" />
          <div class="fig-cap">📌 原书图 12-12/12-13（点击放大）：把 1.5 亿参数的大权重矩阵拆成两个极小的低秩矩阵 A 和 B。</div>
        </div>

        <div class="fig-box">
          <img src="./images/fig_qlora.jpg" alt="QLoRA 4-bit 分布感知分块量化图解" loading="lazy" />
          <div class="fig-cap">📌 原书图 12-17/12-18（点击放大）：QLoRA 用 4-bit NF4 分块量化压缩冻结的基座权重，单张消费级 24G 显卡也能微调！</div>
        </div>

        <h3>🔥 面试必考手算：7B 模型全量训练（FP16 + AdamW）要多少显存？</h3>
        <pre>每 1 个参数大约吃掉 16 字节静态显存：
1. 模型权重 (FP16)        :  2 字节 × 7B =  14 GB
2. 梯度 (FP16)            :  2 字节 × 7B =  14 GB
3. AdamW 优化器状态       : 12 字节 × 7B =  84 GB（FP32主副本4B + 一阶动量4B + 二阶动量4B）
---------------------------------------------------------
合计静态显存 ≈ 112 GB（还不算 Batch 激活值！）→ 单张 80G A100 直接 OOM！</pre>
        <div class="callout tip"><b>何时微调 vs 用 RAG？</b><br/>• 要注入<b>实时变化的私有知识/文档</b> → 坚决用 <b>RAG</b>；<br/>• 要固定<b>特定说话风格/复杂格式</b>、或把大模型能力<b>蒸馏到小模型降本</b> → 用 <b>LoRA/QLoRA 微调</b>（工具首选 LLaMA-Factory）。</div>
      `
    },
    {
      id: 'm2_t3',
      title: '对齐与推理大跃迁：RLHF → DPO → DeepSeek-R1 (GRPO)',
      subtitle: '配原书 3 张神图，彻底看懂 DPO 怎么省掉裁判模型、DeepSeek-R1 怎么顿悟',
      source: '《图解大模型》第 12 章 + 附录 A（含原书图 12-32、A-3、A-9）',
      readMin: 7,
      html: `
        <h3>1. 传统 RLHF（PPO）→ DPO（直接偏好优化）</h3>
        <p>传统 RLHF 要先训练一个独立的“裁判模型（Reward Model）”，训练时同时在显存里养 4 个大模型，又贵又容易训崩。<b>DPO 直接把裁判模型砍了！</b>把待训练模型和冻结的参考模型（Reference Model）放一起对比，直接用数学公式拉高“好回答”的概率、压低“差回答”的概率。</p>
        <div class="fig-box">
          <img src="./images/fig_dpo.jpg" alt="DPO 无奖励模型对齐图解" loading="lazy" />
          <div class="fig-cap">📌 原书图 12-32（点击放大）：DPO 直接对比可训练模型与冻结参考模型的词元概率偏移，省显存又稳定。</div>
        </div>

        <h3>2. DeepSeek-R1 震撼全球的秘密：纯 RL + 自动验算（GRPO）</h3>
        <div class="fig-box">
          <img src="./images/fig_r1_zero_rl.jpg" alt="DeepSeek-R1-Zero 自动验证 RL 图解" loading="lazy" />
          <div class="fig-cap">📌 原书图 A-9/A-10（点击放大）：对数学/代码题一次生成多个解法，用编译器/答案规则自动验算对错，无需人工打分！</div>
        </div>
        <p><b>GRPO 算法</b>连 PPO 的 Critic 价值网络也砍了：同一道题生成 G 个答案，拿组内平均分当及格线，高于平均分就强化、低于平均分就抑制。结果模型自己摸索出了“先打草稿、写长思维链、发现算错自己重算”的<b>顿悟时刻（Aha Moment）</b>！</p>

        <div class="fig-box">
          <img src="./images/fig_deepseek_r1.jpg" alt="DeepSeek-R1 完整 4 步训练总览" loading="lazy" />
          <div class="fig-cap">📌 原书图 A-3（点击放大，强烈建议背下来！）：DeepSeek-R1 完整四步训练链路。</div>
        </div>
        <ol>
          <li><b>冷启动 SFT</b>：喂几千条人工整理的高质量长思考范例（解决纯 RL 输出中英夹杂、乱码问题）；</li>
          <li><b>推理导向 RL</b>：对数学/代码/逻辑题跑大规模 GRPO，拉满智商得到临时推理模型；</li>
          <li><b>拒绝采样 + 新一轮 SFT</b>：用这个高智商临时模型自己批量生成高质量推理数据，混入通用写作/翻译数据重做 SFT；</li>
          <li><b>全场景通用 RL</b>：数学代码继续用规则奖励，日常对话用人类偏好奖励 → 得到最终全能的 <b>DeepSeek-R1</b>！</li>
        </ol>
      `
    },
    {
      id: 'm2_t4',
      title: '分布式训练全景：DP / ZeRO / FSDP / TP / PP / 3D 并行',
      subtitle: '1 张卡装不下 671B 模型，上千张 GPU 是怎么分工合作的？',
      source: '《AI Infra 分布式训练系统_原创》',
      readMin: 5,
      html: `
        <div class="analogy-box">
          <div class="ab-label">💡 10 秒类比：包 10 万个饺子怎么分给 8 个厨师？</div>
          • <b>DP（数据并行）</b>：8 个厨师每人发一套完整工具，每人包 1/8 的馅，包完互相交流经验（All-Reduce 同步梯度）；<br/>
          • <b>ZeRO / FSDP</b>：发现每人备一套完整工具太占厨房（显存），改成共用工具柜，谁用到擀面杖临时借一下用完放回；<br/>
          • <b>PP（流水线并行）</b>：流水线分工——1号和面、2号擀皮、3号包馅、4号煮饺子（适合跨机房/跨机器）；<br/>
          • <b>TP（张量并行）</b>：一个巨型大饺子 1 个人抬不动，8 个人围一圈同时合力包这一个（沟通极频繁，必须站在同一张桌子旁 = 机内 NVLink！）。
        </div>
        <table class="mini-table">
          <tr><th>并行方式</th><th>切分什么</th><th>网络要求与适用场景</th></tr>
          <tr><td><b>DP + ZeRO-1/2/3</b></td><td>切数据；ZeRO 依次切分优化器(1) / 梯度(2) / 权重(3)</td><td>跨机 RDMA；消除显存冗余的最主流方案</td></tr>
          <tr><td><b>TP（张量并行）</b></td><td>把单层大矩阵（QKV/FFN）横竖切开</td><td>每层都要 All-Reduce，<b>必须限制在单机 8 卡 NVLink 内</b></td></tr>
          <tr><td><b>PP（流水线并行）</b></td><td>按 Transformer 层数切到多台机器</td><td>只传相邻层激活值，通信轻，但有流水线气泡</td></tr>
          <tr><td><b>EP（专家并行）</b></td><td>把 MoE 的 256 个专家分摊到不同卡</td><td>All-to-All 通信路由 Token 到对应专家卡</td></tr>
        </table>
      `
    }
  ]
});
