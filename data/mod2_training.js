window.AI_MODULES.push({
  id: 'mod2',
  icon: '🏋️',
  title: '模块 2 · 模型训练、SFT/QLoRA、RL 对齐与分布式训练',
  desc: '配 6 张原生高清 SVG 图解 + 思维导图：大白话讲透训练循环、SFT vs RL、LoRA/QLoRA、DPO、DeepSeek-R1 与 3D 并行',
  tags: ['6张原生SVG图解', 'DeepSeek-R1', '显存账本'],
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
      subtitle: '用“蒙眼学射箭”和原生三步走图解秒懂训练与 SFT/RL 区别',
      source: '核心原理原创图解（对齐《图解大模型》第 12 章）',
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

        <div class="svg-box">
          <svg viewBox="0 0 680 165" xmlns="http://www.w3.org/2000/svg">
            <rect x="10" y="20" width="198" height="125" rx="12" fill="#eff6ff" stroke="#0284c7" stroke-width="1.8"/>
            <text x="109" y="46" fill="#0284c7" font-size="12.5" text-anchor="middle" font-weight="bold">① 预训练 Pre-training</text>
            <text x="109" y="70" fill="#1e293b" font-size="10.5" text-anchor="middle">万亿字无标注互联网文本</text>
            <text x="109" y="92" fill="#334155" font-size="10" text-anchor="middle">任务：文字接龙猜下个词</text>
            <text x="109" y="122" fill="#d97706" font-size="10.5" text-anchor="middle">→ 产出：基座模型(懂知识)</text>
            <path d="M208 82 L240 82" stroke="#0284c7" stroke-width="2.2"/>

            <rect x="240" y="20" width="198" height="125" rx="12" fill="#f5f3ff" stroke="#7c3aed" stroke-width="1.8"/>
            <text x="339" y="46" fill="#7c3aed" font-size="12.5" text-anchor="middle" font-weight="bold">② 监督微调 SFT</text>
            <text x="339" y="70" fill="#1e293b" font-size="10.5" text-anchor="middle">数万条高质量问答示范</text>
            <text x="339" y="92" fill="#334155" font-size="10" text-anchor="middle">任务：照着标准答案模仿</text>
            <text x="339" y="122" fill="#7c3aed" font-size="10.5" text-anchor="middle">→ 产出：对话模型(保下限)</text>
            <path d="M438 82 L470 82" stroke="#7c3aed" stroke-width="2.2"/>

            <rect x="470" y="20" width="198" height="125" rx="12" fill="#ecfdf5" stroke="#059669" stroke-width="2"/>
            <text x="569" y="46" fill="#059669" font-size="12.5" text-anchor="middle" font-weight="bold">③ 强化学习对齐 RL</text>
            <text x="569" y="70" fill="#1e293b" font-size="10.5" text-anchor="middle">好/差偏好对 或 规则验算</text>
            <text x="569" y="92" fill="#334155" font-size="10" text-anchor="middle">任务：靠奖惩试错探索</text>
            <text x="569" y="122" fill="#059669" font-size="10.5" text-anchor="middle">→ 产出：旗舰模型(拔上限)</text>
          </svg>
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
      title: 'LoRA 与 QLoRA 原生图解 + 7B 模型显存账本（面试手算题）',
      subtitle: '为什么 80G A100 都装不下 7B 全量训练？QLoRA 怎么用 24G 卡搞定？',
      source: '核心原理原创图解（对齐《图解大模型》+《AI Engineering》Ch7）',
      readMin: 6,
      html: `
        <div class="analogy-box">
          <div class="ab-label">💡 10 秒类比：不在原版精装书上涂改，而是贴“透明便利贴”</div>
          全量微调要把 70 亿个参数全改一遍，显存炸裂还容易忘掉常识。<br/>
          <b>LoRA</b> 把原书（权重 W）封膜冻住不动，只在旁边贴两张极薄的便利贴（低秩矩阵 A 和 B，参数量不到 1%），只训练这两张便利贴！训练完还能把 <code>W + BA</code> 合并，<b>推理速度 0 损耗</b>！
        </div>

        <div class="svg-box">
          <svg viewBox="0 0 680 200" xmlns="http://www.w3.org/2000/svg">
            <rect x="14" y="72" width="84" height="52" rx="8" fill="#f8fafc" stroke="#64748b" stroke-width="1.5"/>
            <text x="56" y="102" fill="#1e293b" font-size="12" text-anchor="middle" font-weight="bold">输入 x</text>
            <path d="M98 98 L140 52 M98 98 L140 144" stroke="#64748b" stroke-width="1.8"/>

            <!-- Frozen W -->
            <rect x="140" y="18" width="230" height="68" rx="10" fill="#eff6ff" stroke="#0284c7" stroke-width="1.8"/>
            <text x="255" y="45" fill="#0284c7" font-size="12" text-anchor="middle" font-weight="bold">❄️ 冻结原始大权重 W (d × d)</text>
            <text x="255" y="68" fill="#334155" font-size="10" text-anchor="middle">QLoRA：把 W 压成 4-bit NF4 装进单卡！</text>

            <!-- Trainable A & B -->
            <rect x="140" y="114" width="104" height="62" rx="9" fill="#fffbeb" stroke="#d97706" stroke-width="2"/>
            <text x="192" y="140" fill="#d97706" font-size="11.5" text-anchor="middle" font-weight="bold">🔥 矩阵 A</text>
            <text x="192" y="160" fill="#1e293b" font-size="10" text-anchor="middle">(d × r, r=16)</text>
            <path d="M244 145 L266 145" stroke="#d97706" stroke-width="2"/>
            <rect x="266" y="114" width="104" height="62" rx="9" fill="#fffbeb" stroke="#d97706" stroke-width="2"/>
            <text x="318" y="140" fill="#d97706" font-size="11.5" text-anchor="middle" font-weight="bold">🔥 矩阵 B</text>
            <text x="318" y="160" fill="#1e293b" font-size="10" text-anchor="middle">(r × d, 零初始化)</text>

            <path d="M370 52 L426 98 M370 145 L426 98" stroke="#059669" stroke-width="2"/>
            <circle cx="442" cy="98" r="18" fill="#ecfdf5" stroke="#059669" stroke-width="2"/>
            <text x="442" y="104" fill="#059669" font-size="18" text-anchor="middle" font-weight="bold">+</text>
            <path d="M460 98 L494 98" stroke="#059669" stroke-width="2"/>

            <rect x="494" y="48" width="174" height="100" rx="10" fill="#ecfdf5" stroke="#059669" stroke-width="2"/>
            <text x="581" y="76" fill="#059669" font-size="12" text-anchor="middle" font-weight="bold">输出 (W + B·A) x</text>
            <text x="581" y="100" fill="#1e293b" font-size="10" text-anchor="middle">• 仅训 &lt;1% 参数，省显存防遗忘</text>
            <text x="581" y="122" fill="#1e293b" font-size="10" text-anchor="middle">• 上线直接合并 W' = W + BA</text>
            <text x="581" y="140" fill="#d97706" font-size="10" text-anchor="middle">✅ 推理零额外延迟！</text>
          </svg>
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
      subtitle: '配 2 张原生高清 SVG，彻底看懂 DPO 省掉裁判模型、DeepSeek-R1 怎么顿悟',
      source: '核心原理原创图解（对齐《图解大模型》第 12 章 + 附录 A）',
      readMin: 7,
      html: `
        <h3>1. DPO（直接偏好优化）：砍掉奖励模型！</h3>
        <div class="svg-box">
          <svg viewBox="0 0 680 175" xmlns="http://www.w3.org/2000/svg">
            <rect x="12" y="42" width="150" height="90" rx="10" fill="#f8fafc" stroke="#64748b" stroke-width="1.5"/>
            <text x="87" y="68" fill="#1e293b" font-size="11.5" text-anchor="middle" font-weight="bold">偏好数据集</text>
            <text x="87" y="92" fill="#059669" font-size="10.5" text-anchor="middle">✅ 好回答 Chosen</text>
            <text x="87" y="114" fill="#e11d48" font-size="10.5" text-anchor="middle">❌ 差回答 Rejected</text>

            <path d="M162 87 L206 46 M162 87 L206 128" stroke="#64748b" stroke-width="1.8"/>

            <rect x="206" y="18" width="186" height="56" rx="10" fill="#fffbeb" stroke="#d97706" stroke-width="2"/>
            <text x="299" y="42" fill="#d97706" font-size="12" text-anchor="middle" font-weight="bold">🔥 可训练模型 π_θ</text>
            <text x="299" y="62" fill="#334155" font-size="10" text-anchor="middle">算出 Chosen / Rejected 概率</text>

            <rect x="206" y="100" width="186" height="56" rx="10" fill="#eff6ff" stroke="#0284c7" stroke-width="1.8"/>
            <text x="299" y="124" fill="#0284c7" font-size="12" text-anchor="middle" font-weight="bold">❄️ 冻结参考模型 π_ref</text>
            <text x="299" y="144" fill="#334155" font-size="10" text-anchor="middle">防止模型训偏/崩坏的锚点</text>

            <path d="M392 46 L444 87 M392 128 L444 87" stroke="#059669" stroke-width="2"/>
            <rect x="444" y="34" width="224" height="106" rx="10" fill="#ecfdf5" stroke="#059669" stroke-width="2"/>
            <text x="556" y="62" fill="#059669" font-size="12" text-anchor="middle" font-weight="bold">DPO Loss 直接优化</text>
            <text x="556" y="88" fill="#1e293b" font-size="10.5" text-anchor="middle">↑ 拉高好回答相对概率</text>
            <text x="556" y="108" fill="#1e293b" font-size="10.5" text-anchor="middle">↓ 压低差回答相对概率</text>
            <text x="556" y="130" fill="#d97706" font-size="10" text-anchor="middle">✅ 无需独立奖励模型，稳且省显存！</text>
          </svg>
        </div>

        <h3>2. DeepSeek-R1 震撼全球的秘密：GRPO + 完整四步训练链路</h3>
        <div class="svg-box">
          <svg viewBox="0 0 680 215" xmlns="http://www.w3.org/2000/svg">
            <!-- Top: GRPO -->
            <rect x="12" y="10" width="656" height="86" rx="10" fill="#f5f3ff" stroke="#7c3aed" stroke-width="1.6"/>
            <text x="340" y="32" fill="#7c3aed" font-size="12" text-anchor="middle" font-weight="bold">GRPO 强化学习核心（砍掉 PPO Critic 价值网络，靠规则自动验算）</text>
            <text x="340" y="56" fill="#1e293b" font-size="10.8" text-anchor="middle">数学/代码题 → 一次采样 G 个解法 [o₁, o₂, ..., o_G] → 规则/编译器自动判对错打分</text>
            <text x="340" y="78" fill="#059669" font-size="10.8" text-anchor="middle">高于组内平均分 → 强化！低于平均分 → 抑制！⇒ 模型自发涌现长思维链与自我反思（Aha Moment）</text>

            <!-- Bottom: 4 steps -->
            <rect x="12" y="114" width="150" height="86" rx="10" fill="#eff6ff" stroke="#0284c7" stroke-width="1.6"/>
            <text x="87" y="138" fill="#0284c7" font-size="11.5" text-anchor="middle" font-weight="bold">① 冷启动 SFT</text>
            <text x="87" y="160" fill="#334155" font-size="9.8" text-anchor="middle">少量优质长思考数据</text>
            <text x="87" y="180" fill="#64748b" font-size="9.5" text-anchor="middle">解决可读性与乱码</text>
            <path d="M162 157 L180 157" stroke="#0284c7" stroke-width="2"/>

            <rect x="180" y="114" width="150" height="86" rx="10" fill="#fffbeb" stroke="#d97706" stroke-width="1.6"/>
            <text x="255" y="138" fill="#d97706" font-size="11.5" text-anchor="middle" font-weight="bold">② 推理导向 RL</text>
            <text x="255" y="160" fill="#334155" font-size="9.8" text-anchor="middle">数学/代码大规模 GRPO</text>
            <text x="255" y="180" fill="#64748b" font-size="9.5" text-anchor="middle">得到高智商临时模型</text>
            <path d="M330 157 L348 157" stroke="#d97706" stroke-width="2"/>

            <rect x="348" y="114" width="150" height="86" rx="10" fill="#fff1f2" stroke="#e11d48" stroke-width="1.6"/>
            <text x="423" y="138" fill="#e11d48" font-size="11.5" text-anchor="middle" font-weight="bold">③ 造数据 + SFT</text>
            <text x="423" y="160" fill="#334155" font-size="9.8" text-anchor="middle">临时模型生成推理数据</text>
            <text x="423" y="180" fill="#64748b" font-size="9.5" text-anchor="middle">+ 通用写作/翻译数据</text>
            <path d="M498 157 L516 157" stroke="#e11d48" stroke-width="2"/>

            <rect x="516" y="114" width="152" height="86" rx="10" fill="#ecfdf5" stroke="#059669" stroke-width="2"/>
            <text x="592" y="138" fill="#059669" font-size="11.5" text-anchor="middle" font-weight="bold">④ 全场景通用 RL</text>
            <text x="592" y="160" fill="#334155" font-size="9.8" text-anchor="middle">规则奖励 + 人类偏好</text>
            <text x="592" y="180" fill="#059669" font-size="10" text-anchor="middle" font-weight="bold">⇒ 最终 DeepSeek-R1</text>
          </svg>
        </div>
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
          • <b>PP（流水线并行）</b>：流水线分工——1号和面、2号擀皮、3号包馅、4号煮饺子（适合跨机器）；<br/>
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
