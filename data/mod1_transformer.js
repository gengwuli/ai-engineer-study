window.AI_MODULES.push({
  id: 'mod1',
  icon: '🧠',
  title: '模块 1 · Transformer 与大模型核心原理',
  desc: '配原书 6 张高清彩图 + 思维导图：从零看懂分词、自注意力 Q/K/V、KV Cache、GQA、RoPE、FlashAttention 与 MoE',
  tags: ['原书6张彩图', '交互思维导图', '零基础讲透'],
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
      source: '《图解大模型》第 2–3 章（含原书图 3-4）',
      readMin: 6,
      html: `
        <div class="analogy-box">
          <div class="ab-label">💡 10 秒生活类比：超级“成语接龙”机器</div>
          你给大模型发一句“今天北京的天气真”，它并不是一次性把整段回答想好，而是像<b>超级文字接龙</b>：先算出词表里 5 万个词谁接在后面最合理（比如“好”概率 60%、“热”概率 25%），选中“好”拼到末尾变成“今天北京的天气真好”，再把整句话重新送进模型猜下一个词，直到吐出“结束符”才停！
        </div>

        <div class="fig-box">
          <img src="./images/fig_transformer_flow.jpg" alt="Transformer 前向传播全流程" loading="lazy" />
          <div class="fig-cap">📌 原书图 3-4/3-5（点击放大）：分词器查表 → 堆叠 N 层 Transformer 块 → 语言建模头（LM Head）输出词表概率。</div>
        </div>

        <h3>一步步拆解 4 个零件</h3>
        <ol>
          <li><b>分词器（Tokenizer）</b>：电脑不认识汉字，只认识数字。分词器把句子切成一个个“词元（Token）”并编号（如 <code>"我爱AI"</code> → <code>[1520, 892, 15836]</code>）。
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
      subtitle: '不看复杂公式，用“查图书馆”彻底悟透 Attention 矩阵',
      source: '《图解大模型》第 3 章（含原书图 3-19）',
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

        <div class="fig-box">
          <img src="./images/fig_attention_qkv.jpg" alt="QKV 矩阵交互图解" loading="lazy" />
          <div class="fig-cap">📌 原书图 3-18/3-19（点击放大）：输入向量分别乘以 W_Q、W_K、W_V 三个投影矩阵，得到 Q、K、V 后计算相关性评分与加权汇总。</div>
        </div>

        <h3>手把手走一遍计算 3 步骤</h3>
        <pre>步骤 1（算相似度）：Score = Q × Kᵀ / √d_k
  → 为什么要除以 √d_k？维度太大时点积数值会爆掉，Softmax 梯度变成 0 训不动！
步骤 2（变权重）：Weight = Softmax(Score + CausalMask)
  → CausalMask（因果掩码）把“未来词”的分数涂成 -∞，防止训练时偷看后面的标准答案！
步骤 3（融合信息）：Output = Weight × V</pre>

        <h3>多头注意力（Multi-Head）+ FFN 前馈层</h3>
        <ul>
          <li><b>为什么要“多头”？</b>就像同时派 32 个小专家读同一句话：1 号头专门盯指代关系（“它”→“小猫”），2 号头专门盯语法主谓宾，3 号头专门盯情感语气，最后把 32 个视角拼在一起。</li>
          <li><b>FFN（前馈神经网络）干嘛的？</b>自注意力负责“把上下文信息搬运过来”，而 <b>FFN 负责“消化记忆”</b>——研究发现“法国的首都是巴黎”这类世界知识，绝大部分就存在 FFN 的权重矩阵里！</li>
          <li><b>残差连接（Residual）</b>：每层算完都加上原始输入 <code>x + F(x)</code>，就像给信息修了一条“直达电梯”，就算堆 100 层，信号和梯度也不会半路衰减没了。</li>
        </ul>
      `
    },
    {
      id: 'm1_t3',
      title: 'KV Cache 原理 + 现代 LLM 五大架构升级（GQA / RoPE / Llama 3 / MoE）',
      subtitle: '为什么 2024–2026 的大模型比 2017 原始 Transformer 快几十倍？',
      source: '《图解大模型》第 3 章（含原书 4 张核心彩图）',
      readMin: 8,
      html: `
        <h3>升级 1：KV Cache（没有它，大模型慢到没法用！）</h3>
        <p>接龙吐第 100 个词时，前面 99 个词的 K 和 V 其实早就算过了，而且永远不会变！把它们缓存在显存里，每次只算最新 1 个词的 q/k/v，算力直接省几十倍。</p>
        <div class="fig-box">
          <img src="./images/fig_kv_cache.jpg" alt="KV Cache 原理图解" loading="lazy" />
          <div class="fig-cap">📌 原书图 3-10（点击放大）：缓存历史词元的 K 和 V，避免每次生成新词都从头重算整句话。</div>
        </div>

        <h3>升级 2：GQA 分组查询注意力（大幅砍掉 KV Cache 显存！）</h3>
        <p>KV Cache 虽然快，但并发一高显存就爆！原始 MHA（多头注意力）有 32 个头就要存 32 份 K/V；MQA 全共享 1 份太省但变笨；<b>GQA 折中：比如 32 个 Q 头分成 8 组，每 4 个 Q 头共用 1 份 K/V</b>，显存直接砍到 1/4，智商几乎不掉！</p>
        <div class="fig-box">
          <img src="./images/fig_gqa_mqa.jpg" alt="MHA vs MQA vs GQA 图解" loading="lazy" />
          <div class="fig-cap">📌 原书图 3-28（点击放大）：分组查询注意力（GQA）如何通过共享 K/V 在速度、显存与效果间取得黄金平衡。</div>
        </div>

        <h3>升级 3：Llama 3 现代块对比（Pre-Norm + RMSNorm）</h3>
        <div class="fig-box">
          <img src="./images/fig_llama3_arch.jpg" alt="2017 原始 Transformer vs Llama 3 块对比" loading="lazy" />
          <div class="fig-cap">📌 原书图 3-29/3-30（点击放大）：左为 2017 原始架构，右为现代架构（Pre-Norm + RMSNorm + GQA + SwiGLU）。</div>
        </div>

        <h3>升级 4：RoPE 旋转位置嵌入（支持 128K 超长上下文的秘密）</h3>
        <p>Attention 本身不管词的顺序（“狗咬人”和“人咬狗”算出来一样）。RoPE 不在最开头死板地加“第1位/第2位”，而是在每次算 Attention 前，像<b>拧钟表指针</b>一样把 Q 和 K 向量按位置角度旋转——两个词点积时，夹角差天然只取决于它们的<b>相对距离</b>！</p>
        <div class="fig-box">
          <img src="./images/fig_rope.jpg" alt="RoPE 旋转位置嵌入图解" loading="lazy" />
          <div class="fig-cap">📌 原书图 3-32（点击放大）：RoPE 直接在注意力层内部对 Q 和 K 注入相对位置信息。</div>
        </div>

        <h3>升级 5：FlashAttention 与 MoE（混合专家）</h3>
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
      source: '《图解大模型》第 3/6 章 +《AI Engineering》第 2 章',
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
