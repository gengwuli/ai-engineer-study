window.AI_MODULES.push({
  id: 'mod1',
  icon: '🧠',
  title: '模块 1 · Transformer 与大模型核心原理',
  desc: '配 6 张原生高清 SVG 示意图 + 思维导图：从零看懂分词、自注意力 Q/K/V、KV Cache、GQA、RoPE、FlashAttention 与 MoE',
  tags: ['6张原生SVG图解', '交互思维导图', '零基础讲透'],
  mindmap: {
    root: 'Transformer 与 LLM 内部机制',
    branches: [
      { title: '1. 输入处理', items: ['<b>Tokenizer 分词</b>：BPE 子词切分，中文词表压缩率', '<b>Embedding 查表</b>：把每个 Token ID 变成高维向量'] },
      { title: '2. 核心计算块', items: ['<b>Self-Attention</b>：Q(找什么) / K(标签) / V(内容)', '<b>多头注意力</b>：分身并行看语法/指代/语义', '<b>FFN 前馈层</b>：存储世界事实知识 + 残差连接'] },
      { title: '3. 输出与采样', items: ['<b>自回归接龙</b>：每次只吐 1 个词拼回末尾', '<b>Temperature / Top-P</b>：控随机性；<b>受限采样</b>保 100% JSON'] },
      { title: '4. 现代五大升级', items: ['<b>KV Cache</b> 提速', '<b>GQA</b> 省显存', '<b>RoPE</b> 扩长文本', '<b>FlashAttention</b> 省显存 IO', '<b>MoE</b> 解耦参数量与算力'] }
    ]
  },
  topics: [
    {
      id: 'm1_t1',
      title: '大模型是怎么“看懂”文字并逐字接龙的？',
      subtitle: '分词器(Tokenizer) + 词向量(Embedding) + 自回归前向传播',
      source: '核心原理原创图解（对齐《图解大模型》第 2–3 章）',
      readMin: 6,
      html: `
        <div class="analogy-box">
          <div class="ab-label">💡 10 秒生活类比：超级“成语接龙”机器</div>
          你给大模型发一句“今天北京的天气真”，它并不是一次性把整段回答想好，而是像<b>超级文字接龙</b>：先算出词表里 5 万个词谁接在后面最合理（比如“好”概率 60%、“热”概率 25%），选中“好”拼到末尾变成“今天北京的天气真好”，再把整句话重新送进模型猜下一个词，直到吐出“结束符”才停！
        </div>

        <div class="svg-box">
          <svg viewBox="0 0 680 210" xmlns="http://www.w3.org/2000/svg">
            <rect x="10" y="34" width="94" height="58" rx="10" fill="#1e293b" stroke="#38bdf8" stroke-width="1.8"/>
            <text x="57" y="59" fill="#e2e8f0" font-size="11.5" text-anchor="middle" font-weight="bold">输入文本</text>
            <text x="57" y="77" fill="#38bdf8" font-size="10" text-anchor="middle">“今天天气真”</text>
            <path d="M104 63 L128 63" stroke="#38bdf8" stroke-width="2"/>

            <rect x="128" y="34" width="106" height="58" rx="10" fill="#0f2942" stroke="#38bdf8" stroke-width="1.8"/>
            <text x="181" y="57" fill="#38bdf8" font-size="11.5" text-anchor="middle" font-weight="bold">Tokenizer</text>
            <text x="181" y="76" fill="#cbd5e1" font-size="10" text-anchor="middle">ID: [152, 89, 41]</text>
            <path d="M234 63 L258 63" stroke="#a78bfa" stroke-width="2"/>

            <rect x="258" y="34" width="106" height="58" rx="10" fill="#1e1b4b" stroke="#a78bfa" stroke-width="1.8"/>
            <text x="311" y="57" fill="#c4b5fd" font-size="11.5" text-anchor="middle" font-weight="bold">Embedding</text>
            <text x="311" y="76" fill="#cbd5e1" font-size="10" text-anchor="middle">查表→高维向量</text>
            <path d="M364 63 L388 63" stroke="#fbbf24" stroke-width="2"/>

            <rect x="388" y="18" width="128" height="90" rx="12" fill="#2d2009" stroke="#fbbf24" stroke-width="2"/>
            <text x="452" y="46" fill="#fbbf24" font-size="12" text-anchor="middle" font-weight="bold">N 层 Transformer</text>
            <text x="452" y="68" fill="#e2e8f0" font-size="10" text-anchor="middle">Self-Attention (看上下文)</text>
            <text x="452" y="88" fill="#e2e8f0" font-size="10" text-anchor="middle">+ FFN (查事实记忆)</text>
            <path d="M516 63 L540 63" stroke="#34d399" stroke-width="2"/>

            <rect x="540" y="24" width="128" height="78" rx="10" fill="#0f2f24" stroke="#34d399" stroke-width="2"/>
            <text x="604" y="48" fill="#34d399" font-size="11.5" text-anchor="middle" font-weight="bold">LM Head + 采样</text>
            <text x="604" y="68" fill="#e2e8f0" font-size="10" text-anchor="middle">“好” 60% ✅ 选中</text>
            <text x="604" y="86" fill="#94a3b8" font-size="10" text-anchor="middle">“热” 25% / “冷” 8%</text>

            <path d="M604 102 L604 156 L57 156 L57 92" stroke="#fb7185" stroke-width="2" stroke-dasharray="6,4" fill="none"/>
            <rect x="215" y="140" width="250" height="30" rx="15" fill="#2b1224" stroke="#fb7185" stroke-width="1.5"/>
            <text x="340" y="159" fill="#fb7185" font-size="11" text-anchor="middle" font-weight="bold">自回归循环：拼回末尾 → 猜下一个词！</text>
          </svg>
        </div>

        <h3>一步步拆解 4 个零件</h3>
        <ol>
          <li><b>分词器（Tokenizer）</b>：电脑不认识汉字，只认识数字。分词器把句子切成一个个“词元（Token）”并编号。
            <ul>
              <li>主流算法是<b>字节级 BPE</b>：高频词一个整体编号，生僻词拆成字或字节，永远不会报错。</li>
              <li><b>为什么国产模型（Qwen/DeepSeek）跑中文更省钱？</b>因为它们词表里收录了大量常用中文词，同样 1000 个汉字，海外旧模型可能切出 1500 个 Token，国产模型只切出 600 个 Token，直接省一半时间和钱！</li>
            </ul>
          </li>
          <li><b>词元嵌入（Embedding）</b>：拿着编号去字典里查出对应的“坐标向量”（比如 4096 个小数）。<b>意思相近的词，在空间里的坐标离得很近</b>（比如“猫”和“狗”很近，“猫”和“微波炉”很远）。</li>
          <li><b>堆叠的 Transformer 块</b>：真正思考的大脑（比如 Llama-3 8B 有 32 层，DeepSeek-V3 有 61 层），每一层都在提炼上下文语义。</li>
          <li><b>语言建模头（LM Head）</b>：最后一层把向量映射回词表大小（如 128,000 个词），用 Softmax 变成概率分布，挑出下一个词。</li>
        </ol>

        <div class="callout warn"><b>常见误区：为什么大模型经常算错“9.11 和 9.9 谁大”？</b><br/>因为分词器把 <code>9.11</code> 拆成了 <code>[9, ., 11]</code>，模型按版本号/日期的概率直觉去猜，而不是真的像 CPU 那样做浮点减法！</div>
      `
    },
    {
      id: 'm1_t2',
      title: '彻底看懂自注意力（Q / K / V）与 FFN 内部结构',
      subtitle: '用“查图书馆”+ 原生 Q/K/V 矩阵图彻底悟透 Attention',
      source: '核心原理原创图解（对齐《图解大模型》第 3 章）',
      readMin: 7,
      html: `
        <div class="analogy-box">
          <div class="ab-label">💡 10 秒生活类比：去图书馆查资料</div>
          想象句子：<code>“小猫追着球跑，因为<b>它</b>太累了，所以停了下来。”</code><br/>
          当模型读到<b>“它”</b>时，怎么知道“它”指代的是“小猫”而不是“球”？<br/>
          • <b>Q（Query，查询）</b>：“它”举手提问——“我是个会觉得累的动物，谁是我的主语？”<br/>
          • <b>K（Key，书名标签）</b>：前面每个词举牌子——“小猫”举牌【动物、会累】，“球”举牌【圆的、玩具】。<br/>
          • <b>V（Value，书里的内容）</b>：一旦“它”的 Q 和“小猫”的 K 匹配度最高（比如 0.85 分），就把“小猫”的 V（85% 权重）融合进“它”的新向量里！
        </div>

        <div class="svg-box">
          <svg viewBox="0 0 680 230" xmlns="http://www.w3.org/2000/svg">
            <rect x="14" y="84" width="96" height="60" rx="10" fill="#1e293b" stroke="#94a3b8" stroke-width="1.8"/>
            <text x="62" y="110" fill="#e2e8f0" font-size="12" text-anchor="middle" font-weight="bold">输入向量 X</text>
            <text x="62" y="128" fill="#94a3b8" font-size="10" text-anchor="middle">[小猫, 球, 它]</text>

            <path d="M110 114 L145 45 M110 114 L145 114 M110 114 L145 183" stroke="#94a3b8" stroke-width="1.8"/>

            <rect x="145" y="20" width="122" height="50" rx="9" fill="#0f2942" stroke="#38bdf8" stroke-width="1.8"/>
            <text x="206" y="42" fill="#38bdf8" font-size="12" text-anchor="middle" font-weight="bold">Q = X · W_Q</text>
            <text x="206" y="59" fill="#cbd5e1" font-size="9.5" text-anchor="middle">Query：我想找什么</text>

            <rect x="145" y="89" width="122" height="50" rx="9" fill="#2d2009" stroke="#fbbf24" stroke-width="1.8"/>
            <text x="206" y="111" fill="#fbbf24" font-size="12" text-anchor="middle" font-weight="bold">K = X · W_K</text>
            <text x="206" y="128" fill="#cbd5e1" font-size="9.5" text-anchor="middle">Key：我的特征标签</text>

            <rect x="145" y="158" width="122" height="50" rx="9" fill="#0f2f24" stroke="#34d399" stroke-width="1.8"/>
            <text x="206" y="180" fill="#34d399" font-size="12" text-anchor="middle" font-weight="bold">V = X · W_V</text>
            <text x="206" y="197" fill="#cbd5e1" font-size="9.5" text-anchor="middle">Value：实际语义内容</text>

            <path d="M267 45 L312 78 M267 114 L312 78" stroke="#38bdf8" stroke-width="1.8"/>
            <rect x="312" y="46" width="154" height="66" rx="10" fill="#1e1b4b" stroke="#a78bfa" stroke-width="2"/>
            <text x="389" y="70" fill="#c4b5fd" font-size="11.5" text-anchor="middle" font-weight="bold">① 算相关性权重</text>
            <text x="389" y="88" fill="#e2e8f0" font-size="10.5" text-anchor="middle">Softmax(Q·Kᵀ / √d_k)</text>
            <text x="389" y="104" fill="#fb7185" font-size="9.5" text-anchor="middle">小猫 85% | 球 10% | 它 5%</text>

            <path d="M466 79 L510 132 M267 183 L510 132" stroke="#34d399" stroke-width="2"/>
            <rect x="510" y="96" width="156" height="72" rx="10" fill="#0f2f24" stroke="#34d399" stroke-width="2"/>
            <text x="588" y="122" fill="#34d399" font-size="12" text-anchor="middle" font-weight="bold">② 加权融合输出</text>
            <text x="588" y="142" fill="#e2e8f0" font-size="10.5" text-anchor="middle">Output = Weight · V</text>
            <text x="588" y="158" fill="#cbd5e1" font-size="9.5" text-anchor="middle">“它”成功融合了“小猫”！</text>
          </svg>
        </div>

        <h3>手把手拆解 3 个面试必问细节</h3>
        <ul>
          <li><b>为什么要除以 √d_k？</b>维度 d_k 越大，点积方差越大，容易把 Softmax 推到两端梯度为 0 的饱和区，导致训练梯度消失。</li>
          <li><b>为什么训练时要加因果掩码（Causal Mask）？</b>把未来位置的分数涂成 <code>-∞</code>（Softmax 后变 0），防止预测第 t 个词时偷看第 t+1 个词。</li>
          <li><b>多头注意力（Multi-Head）+ FFN</b>：多头就像同时派 32 个小专家读同一句话（看指代、看语法、看语气）；而 <b>FFN（前馈层）</b>负责消化并存储“法国首都是巴黎”这类事实知识！</li>
        </ul>
      `
    },
    {
      id: 'm1_t3',
      title: 'KV Cache + 现代 LLM 五大升级（GQA / Llama 3 / RoPE / FlashAttn / MoE）',
      subtitle: '配 4 张原生对比 SVG 图，一次看透现代大模型为什么快几十倍',
      source: '核心原理原创图解（对齐《图解大模型》第 3 章）',
      readMin: 8,
      html: `
        <h3>升级 1：KV Cache（为什么推理只缓存 K 和 V，不缓存 Q？）</h3>
        <div class="svg-box">
          <svg viewBox="0 0 680 185" xmlns="http://www.w3.org/2000/svg">
            <rect x="14" y="20" width="290" height="145" rx="10" fill="#1e293b" stroke="#38bdf8" stroke-width="1.8"/>
            <text x="159" y="44" fill="#38bdf8" font-size="12" text-anchor="middle" font-weight="bold">显存里的 KV Cache（历史词元直接复用）</text>
            <rect x="28" y="58" width="262" height="40" rx="6" fill="#2d2009" stroke="#fbbf24"/>
            <text x="159" y="82" fill="#fbbf24" font-size="11" text-anchor="middle">K_cache: [K₁(今), K₂(天), K₃(天), K₄(气)]</text>
            <rect x="28" y="108" width="262" height="40" rx="6" fill="#0f2f24" stroke="#34d399"/>
            <text x="159" y="132" fill="#34d399" font-size="11" text-anchor="middle">V_cache: [V₁(今), V₂(天), V₃(天), V₄(气)]</text>

            <rect x="332" y="20" width="136" height="145" rx="10" fill="#1e1b4b" stroke="#a78bfa" stroke-width="1.8"/>
            <text x="400" y="46" fill="#c4b5fd" font-size="11.5" text-anchor="middle" font-weight="bold">新词 “真” 进来</text>
            <text x="400" y="72" fill="#e2e8f0" font-size="10.5" text-anchor="middle">只算它自己的：</text>
            <text x="400" y="96" fill="#38bdf8" font-size="11" text-anchor="middle">q₅（用完即扔）</text>
            <text x="400" y="120" fill="#fbbf24" font-size="11" text-anchor="middle">k₅ → 追加到 K_cache</text>
            <text x="400" y="144" fill="#34d399" font-size="11" text-anchor="middle">v₅ → 追加到 V_cache</text>

            <path d="M468 92 L500 92" stroke="#34d399" stroke-width="2"/>
            <rect x="500" y="42" width="166" height="100" rx="10" fill="#0f2f24" stroke="#34d399" stroke-width="2"/>
            <text x="583" y="72" fill="#34d399" font-size="12" text-anchor="middle" font-weight="bold">1 步算出新词！</text>
            <text x="583" y="96" fill="#e2e8f0" font-size="10.5" text-anchor="middle">q₅ × K_cache[1..5]</text>
            <text x="583" y="118" fill="#cbd5e1" font-size="10" text-anchor="middle">算力 O(N²) → O(N)</text>
          </svg>
        </div>

        <h3>升级 2：MHA vs MQA vs GQA（一图秒懂为什么 GQA 省显存！）</h3>
        <div class="svg-box">
          <svg viewBox="0 0 680 185" xmlns="http://www.w3.org/2000/svg">
            <!-- MHA -->
            <rect x="10" y="12" width="208" height="160" rx="10" fill="#1e293b" stroke="#fb7185" stroke-width="1.5"/>
            <text x="114" y="34" fill="#fb7185" font-size="12" text-anchor="middle" font-weight="bold">MHA 多头注意力</text>
            <text x="114" y="54" fill="#cbd5e1" font-size="10" text-anchor="middle">Q1  Q2  Q3  Q4</text>
            <text x="114" y="76" fill="#94a3b8" font-size="11" text-anchor="middle">↓    ↓    ↓    ↓</text>
            <text x="114" y="98" fill="#fbbf24" font-size="10" text-anchor="middle">KV1 KV2 KV3 KV4</text>
            <text x="114" y="130" fill="#e2e8f0" font-size="10" text-anchor="middle">每头独立 KV，效果最好</text>
            <text x="114" y="150" fill="#fb7185" font-size="10" text-anchor="middle">❌ KV Cache 显存爆炸</text>
            <!-- GQA -->
            <rect x="236" y="12" width="208" height="160" rx="10" fill="#0f2f24" stroke="#34d399" stroke-width="2"/>
            <text x="340" y="34" fill="#34d399" font-size="12" text-anchor="middle" font-weight="bold">GQA 分组查询（主流✅）</text>
            <text x="340" y="54" fill="#cbd5e1" font-size="10" text-anchor="middle">[Q1 Q2]     [Q3 Q4]</text>
            <text x="340" y="76" fill="#34d399" font-size="11" text-anchor="middle">↘ ↙          ↘ ↙</text>
            <text x="340" y="98" fill="#fbbf24" font-size="10.5" text-anchor="middle">KV_组1        KV_组2</text>
            <text x="340" y="130" fill="#e2e8f0" font-size="10" text-anchor="middle">多 Q 分组共享 KV</text>
            <text x="340" y="150" fill="#34d399" font-size="10" text-anchor="middle">✅ 显存砍到 1/4 几乎不掉点</text>
            <!-- MQA -->
            <rect x="462" y="12" width="208" height="160" rx="10" fill="#1e293b" stroke="#fbbf24" stroke-width="1.5"/>
            <text x="566" y="34" fill="#fbbf24" font-size="12" text-anchor="middle" font-weight="bold">MQA 多查询注意力</text>
            <text x="566" y="54" fill="#cbd5e1" font-size="10" text-anchor="middle">Q1  Q2  Q3  Q4</text>
            <text x="566" y="76" fill="#94a3b8" font-size="11" text-anchor="middle">↘   ↓   ↓   ↙</text>
            <text x="566" y="98" fill="#fbbf24" font-size="10.5" text-anchor="middle">[唯一 1 组 KV]</text>
            <text x="566" y="130" fill="#e2e8f0" font-size="10" text-anchor="middle">全员共用 1 组 KV，最省</text>
            <text x="566" y="150" fill="#fbbf24" font-size="10" text-anchor="middle">⚠️ 表达能力下降易掉点</text>
          </svg>
        </div>

        <h3>升级 3：2017 原始块 vs 2024 现代 Llama 3 块 + RoPE 位置旋转</h3>
        <div class="svg-box">
          <svg viewBox="0 0 680 180" xmlns="http://www.w3.org/2000/svg">
            <rect x="14" y="14" width="210" height="152" rx="10" fill="#1e293b" stroke="#94a3b8" stroke-width="1.5"/>
            <text x="119" y="38" fill="#94a3b8" font-size="12" text-anchor="middle" font-weight="bold">2017 原始 Transformer</text>
            <text x="119" y="64" fill="#cbd5e1" font-size="10.5" text-anchor="middle">• 开头加绝对位置编码</text>
            <text x="119" y="88" fill="#cbd5e1" font-size="10.5" text-anchor="middle">• Post-Norm + LayerNorm</text>
            <text x="119" y="112" fill="#cbd5e1" font-size="10.5" text-anchor="middle">• 传统 MHA 多头注意力</text>
            <text x="119" y="136" fill="#cbd5e1" font-size="10.5" text-anchor="middle">• 普通 ReLU FFN</text>

            <path d="M228 90 L262 90" stroke="#38bdf8" stroke-width="2.5"/>
            <text x="245" y="80" fill="#38bdf8" font-size="11" text-anchor="middle">进化</text>

            <rect x="266" y="14" width="210" height="152" rx="10" fill="#0f2942" stroke="#38bdf8" stroke-width="2"/>
            <text x="371" y="38" fill="#38bdf8" font-size="12" text-anchor="middle" font-weight="bold">现代架构 (Llama 3/Qwen)</text>
            <text x="371" y="64" fill="#e2e8f0" font-size="10.5" text-anchor="middle">• 注意力内注入 RoPE 旋转</text>
            <text x="371" y="88" fill="#e2e8f0" font-size="10.5" text-anchor="middle">• Pre-Norm + RMSNorm(更快)</text>
            <text x="371" y="112" fill="#34d399" font-size="10.5" text-anchor="middle">• GQA 分组注意力(省显存)</text>
            <text x="371" y="136" fill="#e2e8f0" font-size="10.5" text-anchor="middle">• SwiGLU 门控 FFN / MoE</text>

            <rect x="492" y="14" width="176" height="152" rx="10" fill="#1e1b4b" stroke="#a78bfa" stroke-width="1.8"/>
            <text x="580" y="38" fill="#c4b5fd" font-size="12" text-anchor="middle" font-weight="bold">RoPE 旋转直觉</text>
            <circle cx="580" cy="96" r="36" fill="none" stroke="#475569" stroke-width="1.5" stroke-dasharray="3,3"/>
            <line x1="580" y1="96" x2="612" y2="82" stroke="#38bdf8" stroke-width="2.5"/>
            <line x1="580" y1="96" x2="562" y2="64" stroke="#fbbf24" stroke-width="2.5"/>
            <text x="615" y="78" fill="#38bdf8" font-size="9.5">词m(mθ)</text>
            <text x="546" y="60" fill="#fbbf24" font-size="9.5">词n(nθ)</text>
            <text x="580" y="152" fill="#e2e8f0" font-size="9.8" text-anchor="middle">点积只取决于相对距离 (m-n)θ</text>
          </svg>
        </div>

        <h3>升级 4 &amp; 5：FlashAttention 与 MoE（混合专家）</h3>
        <ul>
          <li><b>FlashAttention</b>：不减少计算量，但把原本要反复读写慢速大显存（HBM）的注意力矩阵，切成小块放进 GPU 极高速的片上小缓存（SRAM）里一次算完，速度快 2~4 倍、显存省 10 倍。</li>
          <li><b>MoE（混合专家，DeepSeek-V3/R1 核心）</b>：把 FFN 拆成 256 个小“专科医生”，每次来一个词，分诊台（Router）只叫最对口的 8 个医生干活！<b>总脑容量 671B，实际每次只算 37B</b>，又聪明又便宜。</li>
        </ul>
      `
    },
    {
      id: 'm1_t4',
      title: '采样控制（Temperature / Top-P）与 100% 合法 JSON 的秘密',
      subtitle: '工程调参指南：什么时候设 0？受限解码怎么做到的？',
      source: '核心原理整理（对齐《图解大模型》+《AI Engineering》）',
      readMin: 4,
      html: `
        <table class="mini-table">
          <tr><th>任务场景</th><th>推荐 Temperature</th><th>原因</th></tr>
          <tr><td>信息抽取 / JSON / 代码 / RAG</td><td><code>0.0 ~ 0.2</code></td><td>追求稳定准确，绝不乱发挥</td></tr>
          <tr><td>日常客服 / 总结翻译</td><td><code>0.3 ~ 0.5</code></td><td>自然流畅同时保持忠实</td></tr>
          <tr><td>头脑风暴 / 广告文案 / 写小说</td><td><code>0.7 ~ 0.9</code></td><td>拉平概率分布，增加创意多样性</td></tr>
        </table>
        <h3>为什么 OpenAI/DeepSeek 的 Structured Output 能保证 100% 合法 JSON？</h3>
        <p>它用的不是“求求你输出 JSON”这种口头祈祷，而是底层<b>受限采样（Constrained Decoding）</b>：把你的 JSON Schema 编译成有限状态机（FSM），每吐一个词前，如果此刻语法规定后面只能跟引号 <code>"</code> 或数字，推理引擎就直接把词表里其他 12 万个非法词的概率强行涂成 0（Logit Masking），模型想错都错不了！</p>
      `
    }
  ]
});
