// 模块 1 教科书级深度精读（全 4 节：问题起源 + 逐帧机制 + 数字手算 + 工程代码 + 踩坑 + 面试 3 连问）
(function () {
  function attach(id, deepHtml, mins) {
    (window.AI_MODULES || []).forEach((m) => {
      const t = m.topics.find((x) => x.id === id);
      if (t) { t.deepHtml = deepHtml; t.readMin = mins || 12; }
    });
  }

  attach('m1_t1', `
    <h3>① 问题起源：为什么不能直接按“单个汉字”或“整个英文单词”喂给模型？</h3>
    <ul>
      <li><b>按整个单词建词表（Word-level）</b>：英文加各种时态、拼写错误、代码变量名（如 <code>getUserOrderById</code>）轻轻松松超过 500 万个词，Embedding 表直接撑爆显存；遇到没见过的词只能变成 <code>&lt;UNK&gt;</code>（丢失全部语义）。</li>
      <li><b>按单个字符建词表（Char-level）</b>：词表极小（几百到几千），但一句话被切得太碎（“Transformer”变成 11 个 Token），上下文窗口瞬间被吃光，且 Attention 计算量是长度的平方 $O(N^2)$，推理慢 10 倍！</li>
      <li><b>破局方案：子词切分（Subword / Byte-level BPE）</b>——高频词保持完整（如 <code>"the"</code>、<code>"人工智能"</code>），生僻词自动拆成常见词根（如 <code>"unbelievable"</code> → <code>["un", "believ", "able"]</code>），极端生僻字符退化成 UTF-8 字节（0~255），<b>彻底消灭 OOV（未登录词）</b>！</li>
    </ul>

    <h3>② 逐帧拆解：BPE 分词表是怎么“炼”出来的？</h3>
    <pre>假设训练语料只有 4 个词（带出现次数）：
  "low" (5次), "lower" (2次), "newest" (6次), "widest" (3次)

Step 0（拆成最小单位）：
  l o w &lt;/w&gt; (5) | l o w e r &lt;/w&gt; (2) | n e w e s t &lt;/w&gt; (6) | w i d e s t &lt;/w&gt; (3)

Step 1（统计所有相邻字符对频率）：
  ('e','s'): 6+3=9 次 🏆最高！ → 合并成新词元 'es'
Step 2：('es','t'): 9 次 🏆最高！ → 合并成 'est'
Step 3：('est','&lt;/w&gt;'): 9 次 → 合并成 'est&lt;/w&gt;'
Step 4：('l','o'): 5+2=7 次 → 合并成 'lo'；接着 ('lo','w') → 'low'
……循环合并 100,000 次，就得到最终词表（Merge Rules）！</pre>

    <h3>③ 手算一笔账：词表大小与中文压缩率如何影响显存和账单？</h3>
    <p>假设隐藏维度 <code>d_model = 4096</code>，FP16（每数 2 字节）：</p>
    <ul>
      <li><b>Llama-2（词表 32,000）</b>：Embedding 矩阵 = <code>32,000 × 4,096 × 2B ≈ 262 MB</code>。但中文极少，1 个汉字常被拆成 2~3 个 UTF-8 字节 Token → <b>1000 汉字消耗 ~2000 Token</b>！</li>
      <li><b>Qwen-2.5（词表 151,936）</b>：Embedding 矩阵 = <code>151,936 × 4,096 × 2B ≈ 1.24 GB</code>（多占 1GB 显存），但收录了海量高频中文词根 → <b>1000 汉字仅消耗 ~650 Token</b>！推理吐字速度快 3 倍，API 费用省 65%！</li>
    </ul>

    <h3>④ 核心工程代码：用 tiktoken 实测中英文 Token 消耗与 Chat Template</h3>
    <pre># 工程中做上下文截断和计费，千万不要用 len(text) 算字数，必须用对应模型的 Tokenizer！
import tiktoken

enc = tiktoken.get_encoding("cl100k_base")
for s in ["Hello world!", "大模型推理加速", "9.11 vs 9.9"]:
    ids = enc.encode(s)
    tokens = [enc.decode([i]) for i in ids]
    print(f"{s} -> {len(ids)} tokens: {tokens}")

# Chat Template（对话模板）决定了模型怎么分清“系统/用户/助手”：
# &lt;|im_start|&gt;system\n你是一位资深工程师&lt;|im_end|&gt;\n
# &lt;|im_start|&gt;user\n什么是BPE？&lt;|im_end|&gt;\n
# &lt;|im_start|&gt;assistant\n   &lt;-- 模型从这里开始自回归接龙，直到吐出 &lt;|im_end|&gt; 停下！</pre>

    <h3>⑤ 生产级踩坑清单</h3>
    <ul>
      <li><b>踩坑 1：微调和推理用了不同的 Chat Template</b> → 模型不知道何时输出 <code>&lt;|im_end|&gt;</code>，直接无限复读停不下来（死循环烧光 <code>max_tokens</code>）。</li>
      <li><b>踩坑 2：用同一句英文+空格测试模型行为突变</b> → 在 BPE 里 <code>"apple"</code> 和 <code>" apple"</code>（前面带空格）是两个完全不同的 Token ID！Prompt 末尾千万别乱留多余空格。</li>
    </ul>

    <h3>⑥ 面试官 3 连环深挖 Q&amp;A</h3>
    <p><b>Q1：同一句话在指定词表下，分词结果是不是唯一的？</b><br/>
    答：BPE 在推理时严格按训练好的 Merge Rules 优先级顺序贪心合并，所以切分是确定的；但像 Unigram（SentencePiece）等概率分词器在训练时可以做 Subword Regularization（故意随机按不同方式切分以增强鲁棒性）。</p>
    <p><b>Q2：为什么大模型的 Token Embedding 和最后一层 LM Head 常常“共享权重（Weight Tying）”？</b><br/>
    答：Embedding 把 ID 映射到语义向量（<code>[V, d]</code>），LM Head 把最终向量投影回词表打分（<code>[d, V]</code>），互为逆过程。小模型（如 1B~3B）共享权重可直接省下几亿参数显存；但超大模型（70B+）为了追求极限表达力通常解绑独立训练。</p>
    <p><b>Q3：大模型做工具调用（Function Calling）时，怎么区分“普通回复文本”和“调用工具指令”？</b><br/>
    答：靠微调阶段引入的专用控制 Token（如 <code>&lt;tool_call&gt;...&lt;/tool_call&gt;</code>）。当推理引擎检测到模型吐出 <code>&lt;tool_call&gt;</code>，就会截断流式文本输出，把里面的 JSON 解析成结构化 <code>tool_calls</code> 字段返回给你的业务代码。</p>
  `, 12);

  attach('m1_t2', `
    <h3>① 问题起源：RNN / LSTM 为什么被 Transformer 彻底淘汰？</h3>
    <ul>
      <li><b>RNN 无法并行训练</b>：算第 100 个词必须等第 99 个词的隐藏状态算完，像单行道堵车，1000 张 GPU 也发挥不出威力；</li>
      <li><b>长距离遗忘</b>：句子超过 100 个词，开头的主语信息经过几十次矩阵连乘早就被稀释光了。</li>
      <li><b>Transformer 的革命</b>：彻底抛弃循环，让句子里<b>任意两个词一步直连（路径长度永远是 1）</b>，训练时整个序列一次性矩阵并行算完！</li>
    </ul>

    <h3>② 逐帧拆解：用真实张量维度手推多头自注意力（Multi-Head Attention）</h3>
    <p>假设：<code>Batch = 1</code>，句子长度 <code>N = 4</code>，模型维度 <code>d_model = 512</code>，头数 <code>h = 8</code>，每头维度 <code>d_k = 64</code>。</p>
    <pre># 完整 PyTorch 风格多头自注意力实现（带逐行维度标注）
class MultiHeadSelfAttention(nn.Module):
    def __init__(self, d_model=512, num_heads=8):
        super().__init__()
        self.h = num_heads
        self.d_k = d_model // num_heads       # 64
        self.W_qkv = nn.Linear(d_model, 3 * d_model, bias=False)
        self.W_o   = nn.Linear(d_model, d_model, bias=False)

    def forward(self, x, causal_mask):        # x: [B, N, 512]
        B, N, D = x.shape
        # 1. 一次矩阵乘同时算出 Q, K, V（比拆成 3 次乘更吃满 GPU 算力）
        qkv = self.W_qkv(x)                   # [B, N, 1536]
        q, k, v = qkv.chunk(3, dim=-1)        # 各为 [B, N, 512]

        # 2. 拆分成 8 个头并交换维度：[B, 8, N, 64]
        q = q.view(B, N, self.h, self.d_k).transpose(1, 2)
        k = k.view(B, N, self.h, self.d_k).transpose(1, 2)
        v = v.view(B, N, self.h, self.d_k).transpose(1, 2)

        # 3. 缩放点积注意力：[B, 8, N, 64] @ [B, 8, 64, N] -> [B, 8, N, N]
        scores = (q @ k.transpose(-2, -1)) / math.sqrt(self.d_k)
        scores = scores.masked_fill(causal_mask == 0, float('-inf'))
        attn_weights = F.softmax(scores, dim=-1)

        # 4. 加权聚合 V：[B, 8, N, N] @ [B, 8, N, 64] -> [B, 8, N, 64]
        out = attn_weights @ v

        # 5. 拼回 8 个头并过输出投影矩阵 W_o（融合各头视角）
        out = out.transpose(1, 2).contiguous().view(B, N, D)  # [B, N, 512]
        return self.W_o(out)</pre>

    <h3>③ 手算细节：为什么非要除以 √d_k？（不靠背，直接算！）</h3>
    <p>假设 Q 和 K 的每个分量独立服从标准正态分布（均值 0，方差 1）。两个长度为 <code>d_k = 64</code> 的向量点积：<code>q·k = Σ q_i k_i</code>，根据方差可加性，总方差 = <code>64 × 1 = 64</code>，标准差 = <code>8</code>！</p>
    <p>这意味着点积动辄出现 <code>+16</code> 和 <code>-8</code>。送进 <code>Softmax([16, -8])</code> 会变成 <code>[0.99999999996, 0.00000000004]</code>——导数几乎为 <b>0</b>（梯度彻底消失，参数纹丝不动）。除以 <code>√64 = 8</code> 后，方差被精准拉回 1，Softmax 始终工作在梯度最灵敏的黄金区间！</p>

    <h3>④ 为什么已经有 Softmax 非线性，还必须加 FFN（前馈网络）？</h3>
    <ul>
      <li><b>职责完全不同</b>：Attention 只是在<b>不同词元之间做加权平均（跨位置搬运信息）</b>，对单个词元内部的特征维度几乎没有非线性重塑能力；</li>
      <li><b>FFN（现代常用 SwiGLU）</b>先把维度放大 2.7~4 倍（如 <code>4096 → 14336 → 4096</code>），在高维稀疏空间里做复杂的非线性特征组合——可解释性实验（ROME）证明，大模型记住的“姚明身高 2.26 米”这类事实知识主要就存在 FFN 权重里！</li>
    </ul>

    <h3>⑤ 面试官 3 连环深挖 Q&amp;A</h3>
    <p><b>Q1：为什么 BERT 适合做检索/分类，而现代对话大模型几乎全用仅解码器（Decoder-only）？</b><br/>
    答：BERT 双向可见，适合理解整句生成 Embedding；但 Decoder-only 架构极简统一、训练时每个 Token 都能产生监督信号（效率远高于 BERT 只 Mask 15% 词）、推理天然支持 KV Cache 复用，且在 Scaling Law 下零样本/少样本泛化能力最强。</p>
    <p><b>Q2：如果把训练样本多条拼接塞进同一个 8K 上下文（Packing）提速，怎么防止样本 A 和样本 B 互相“串台”？</b><br/>
    答：把原本的下三角因果掩码升级为<b>块对角因果掩码（Block-Diagonal Causal Mask）</b>——样本 B 的词元只能看到样本 B 内部的前序词，对样本 A 的位置掩码全部设为 <code>-∞</code>，同时重置样本 B 的 RoPE 位置编号从 0 开始！</p>
    <p><b>Q3：残差连接和 LayerNorm 为什么现代全改成 Pre-Norm（先归一化再进子层）而不是原始论文的 Post-Norm？</b><br/>
    答：Post-Norm 在深层网络（>24 层）中梯度经过主干 Norm 容易爆炸，必须极其精细地调 Warmup 否则直接 NaN；Pre-Norm 让残差主干保持一条完全无阻碍的恒等通道，上百层大模型也能稳如老狗地收敛。</p>
  `, 14);

  attach('m1_t3', `
    <h3>① FlashAttention 深度拆解：为什么不减少计算量却快 3 倍？</h3>
    <div class="svg-box">
      <svg viewBox="0 0 680 155" xmlns="http://www.w3.org/2000/svg">
        <rect x="14" y="20" width="210" height="115" rx="10" fill="#fff1f2" stroke="#e11d48" stroke-width="1.6"/>
        <text x="119" y="44" fill="#e11d48" font-size="12" text-anchor="middle" font-weight="bold">传统 Attention（显存 IO 瓶颈）</text>
        <text x="119" y="68" fill="#1e293b" font-size="10" text-anchor="middle">1. 算 QKᵀ → 写回慢速 HBM(N×N)</text>
        <text x="119" y="90" fill="#1e293b" font-size="10" text-anchor="middle">2. 读 HBM 算 Softmax → 再写回</text>
        <text x="119" y="112" fill="#e11d48" font-size="10" text-anchor="middle">❌ 显存占 O(N²)，90% 时间在搬数据</text>
        <path d="M224 77 L264 77" stroke="#0284c7" stroke-width="2.2"/>
        <rect x="264" y="16" width="402" height="123" rx="10" fill="#ecfdf5" stroke="#059669" stroke-width="2"/>
        <text x="465" y="40" fill="#059669" font-size="12" text-anchor="middle" font-weight="bold">FlashAttention（分块 Tiling + 在线增量 Softmax）</text>
        <text x="465" y="66" fill="#1e293b" font-size="10.5" text-anchor="middle">• 片上 SRAM 极快（~19 TB/s）但仅 20 MB；HBM 慢（~3 TB/s）但大（80 GB）</text>
        <text x="465" y="90" fill="#1e293b" font-size="10.5" text-anchor="middle">• 把 Q/K/V 切块搬进 SRAM，用“在线 Softmax”动态修正历史最大值 m 和分母 l</text>
        <text x="465" y="116" fill="#059669" font-size="10.5" text-anchor="middle" font-weight="bold">✅ 绝不落盘 N×N 中间矩阵！显存 O(N²)→O(N)，速度快 2~4 倍且结果数学精确等价</text>
      </svg>
    </div>
    <p><b>在线 Softmax（Online Softmax）的核心魔法</b>：通常算 Softmax 必须先把整行最大值 <code>m</code> 找出来才能算分母，好像没法分块。FlashAttention 记录当前已见块的最大值 <code>m_old</code> 和分母 <code>l_old</code>；当新一块进来发现更大的最大值 <code>m_new</code> 时，只需把旧累加结果乘以缩放因子 <code>exp(m_old - m_new)</code> 就能精准修正，<b>一遍扫描搞定，完全不需要保存 N×N 大矩阵</b>！</p>

    <h3>② RoPE（旋转位置嵌入）为什么长文本外推有极限？怎么把 8K 扩到 128K？</h3>
    <ul>
      <li><b>RoPE 的本质</b>：把向量的每两个相邻维度 <code>(x_2i, x_{2i+1})</code> 看成二维复平面上的点，按不同频率 <code>θ_i = base^(-2i/d)</code> 旋转 <code>m · θ_i</code> 角度。低维转得飞快（捕捉相邻词语法），高维转得极慢（捕捉长距离段落关系）。</li>
      <li><b>为什么超过训练长度（如 8K→32K）会直接乱码？</b>因为高维角度旋转到了训练时从未见过的“陌生角度区域”！</li>
      <li><b>扩长上下文 3 步标准解法（如 YaRN / NTK-aware 插值）</b>：把旋转基数 <code>base</code> 从 <code>10,000</code> 调大到 <code>500,000</code>（放慢旋转角速度，把 32K 压缩回熟悉的旋转角度范围）+ 用几百步长文本数据做继续预训练微调即可！</li>
    </ul>

    <h3>③ MoE（混合专家）深度剖析：路由坍塌与 DeepSeek 创新</h3>
    <p>MoE 最大的训练噩梦是<b>路由坍塌（Routing Collapse）</b>：少数几个热门专家抢走 90% 的 Token，导致对应 GPU 显存和算力爆掉（木桶效应拖慢全集群），而其他专家根本没得到训练变成废参数。</p>
    <ul>
      <li><b>传统解法</b>：给总 Loss 加一个辅助均衡损失 <code>α · L_balance</code>，但权重 α 太大又会干扰主语言建模精度。</li>
      <li><b>DeepSeek-V3 绝招（无辅助损失负载均衡）</b>：给每个专家维护一个不参与反向传播的动态偏置 <code>b_i</code>。每一步统计各专家负载：超载的专家 <code>b_i -= γ</code>，闲着的专家 <code>b_i += γ</code>，完全不污染主梯度！同时引入 <b>Shared Experts（共享专家）</b>专门吸收通用语法常识，让路由专家专注垂直专业知识。</li>
    </ul>

    <h3>④ 面试官 3 连环深挖 Q&amp;A</h3>
    <p><b>Q1：LayerNorm 和 BatchNorm 有什么区别？为什么 Llama-3 又换成了 RMSNorm？</b><br/>
    答：BatchNorm 跨样本按特征列归一化，文本长度不一且小 Batch 统计极不稳；LayerNorm 在单个 Token 内部按隐藏维度归一化，不受 Batch 大小影响。<b>RMSNorm</b> 进一步发现减去均值（re-centering）对大模型几乎没增益，干脆砍掉均值计算只做均方根缩放，精度持平但速度提升 10%~20%。</p>
    <p><b>Q2：GQA 和“直接减少注意力头数”有什么本质区别？</b><br/>
    答：直接砍头数会大幅削弱 Query 提取多维特征的能力（模型变笨）；GQA 保留完整的 32/64 个 Query 头，只压缩 K/V 头数，在保住表达力的同时精准砍掉 Decode 阶段最吃显存带宽的 KV Cache！</p>
    <p><b>Q3：DeepSeek-V2/V3 的 MLA（多头潜在注意力）比 GQA 更牛在哪？</b><br/>
    答：GQA 还是直接存 K 和 V；<b>MLA 把 K 和 V 联合压缩投影成一个极低维的潜向量 c_KV（比如 512 维）存进 KV Cache</b>，推理时通过矩阵吸收技巧还原计算——把 KV Cache 显存压到传统 MHA 的 <b>5%~10%</b>，同时效果甚至超过 MHA！</p>
  `, 14);

  attach('m1_t4', `
    <h3>① 采样全链路代码：Temperature + Top-K + Top-P（核采样）执行顺序</h3>
    <pre># 推理引擎每吐一个词时，采样器的真实执行流水线：
logits = model_output_logits           # 形状 [vocab_size]
logits = logits / max(temperature, 1e-6) # 1. 先按温度缩放（T越小，高分差距拉越大）

# 2. Top-K 过滤：只留分数最高的 K 个词，其余置 -inf
if top_k > 0:
    thresh = torch.topk(logits, top_k).values[-1]
    logits[logits < thresh] = float('-inf')

# 3. Top-P（核采样）：按概率从大到小累加，砍掉累计超过 p（如 0.9）的长尾词
probs = softmax(logits)
sorted_probs, sorted_idx = torch.sort(probs, descending=True)
cum_probs = torch.cumsum(sorted_probs, dim=-1)
remove_mask = cum_probs > top_p
remove_mask[1:] = remove_mask[:-1].clone(); remove_mask[0] = False  # 至少保留第 1 名
probs[sorted_idx[remove_mask]] = 0.0
probs = probs / probs.sum()            # 重新归一化

next_token = torch.multinomial(probs, num_samples=1)</pre>
    <h3>② 工程避坑指南</h3>
    <ul>
      <li><b>不要同时狂调 Temperature 和 Top-P</b>：通常固定 <code>top_p=1.0</code> 只调 <code>temperature</code>，或者固定 <code>temperature=1.0</code> 只调 <code>top_p</code>。</li>
      <li><b>受限解码（Structured Outputs）的隐藏开销</b>：首次把复杂递归 JSON Schema 编译成 FSM 状态机可能需要几十毫秒（首次请求慢），生产引擎（vLLM/xgrammar/Outlines）会缓存编译好的 FSM，后续请求几乎零开销。</li>
    </ul>
  `, 10);
})();
