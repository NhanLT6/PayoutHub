---
title: "Giao việc code cho agent: kiểm soát bằng các lớp kiểm chứng"
---

# Giao việc code cho agent

Coding agent như Claude Code hay Codex đọc repo, sửa file, chạy lệnh và tự lặp tới khi nó cho là xong. Câu hỏi thật không phải "agent có giỏi không" mà là **làm sao biết việc nó làm là đúng mà không phải đọc lại từng dòng**. Trang này trả lời bằng một khung: kiểm soát một agent nghĩa là xếp nhiều lớp kiểm chứng, mỗi lớp bắt một kiểu sai mà lớp khác bỏ sót. Đi theo đường một thay đổi: plan được duyệt, check chạy được trả pass hoặc fail, luật cứng mà model không vượt qua được, reviewer chưa thấy cách code được viết, cổng prod do người giữ. Lớp cuối nói về chính Nhân: giao hết thì hiểu code kém đi.

Ví dụ xuyên trang là chính site này: Codex viết trang theo `AGENTS.md` trên branch riêng, Claude review rồi mới đưa vào, không agent nào merge vào `main`. Phần agent là gì, workflow khác agent ở đâu đã có ở [Workflow hay agent](/ai/agents#agent-loop); cách đo một trợ lý LLM có ở [Eval](/ai/evals).

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="caAcc" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## Bản đồ chủ đề: một thay đổi đi qua năm lớp kiểm chứng {#topic-map}

**Một thay đổi do agent viết đi qua plan, check, luật cứng, reviewer và cổng prod, còn Nhân đọc plan và diff để giữ hiểu biết về code.**

<div class="fig">
<svg viewBox="0 0 660 265" style="min-width:0;max-width:720px;margin:auto" role="group" aria-label="Năm lớp theo thứ tự: plan được duyệt, check trả pass hoặc fail có vòng tự sửa, hook và deny rule, reviewer có context mới, cổng prod do người giữ. Nhân đọc plan và diff để hiểu code. Bẫy đỏ: chỉ nói đã pass, CLAUDE.md không cứng, cùng context cùng mù, tự merge vào main, giao hết thì hiểu kém đi.">
<g font-size="12" text-anchor="middle">
<a :href="$withBase('/ai/coding-agents#plan-first')" style="text-decoration:none">
<rect class="boxAcc" x="20" y="60" width="104" height="70" rx="8"/>
<circle class="boxAcc" cx="34" cy="60" r="10"/><text x="34" y="64.5" font-size="12" font-weight="700" class="accT">1</text>
<rect class="ln" x="62" y="70" width="20" height="24" rx="3" fill="none"/><path class="lnOk" d="M66 84 l4 4 l8 -9" fill="none"/>
<text x="72" y="118">Plan được duyệt</text>
</a>
<line class="lnAcc" x1="124" y1="95" x2="146" y2="95" marker-end="url(#caAcc)"/>
<a :href="$withBase('/ai/coding-agents#checks')" style="text-decoration:none">
<rect class="box" x="148" y="60" width="104" height="70" rx="8"/>
<circle class="boxAcc" cx="162" cy="60" r="10"/><text x="162" y="64.5" font-size="12" font-weight="700" class="accT">2</text>
<circle class="boxOk" cx="186" cy="82" r="9"/><path class="lnOk" d="M181 82 l3 3 l6 -6" fill="none"/>
<circle class="boxBad" cx="214" cy="82" r="9"/><path class="lnBad" d="M210 78 l8 8 m0 -8 l-8 8"/>
<text x="200" y="118">Check pass/fail</text>
<path class="lnAcc" d="M236 60 C236 30 186 30 186 56" fill="none" marker-end="url(#caAcc)"/>
<text x="204" y="26" font-size="10.5" class="muted">vòng tự sửa</text>
<text x="200" y="150" font-size="10.5" class="badT">chỉ nói "đã pass"</text>
</a>
<line class="lnAcc" x1="252" y1="95" x2="274" y2="95" marker-end="url(#caAcc)"/>
<a :href="$withBase('/ai/coding-agents#hard-rules')" style="text-decoration:none">
<rect class="box" x="276" y="60" width="104" height="70" rx="8"/>
<circle class="boxAcc" cx="290" cy="60" r="10"/><text x="290" y="64.5" font-size="12" font-weight="700" class="accT">3</text>
<path class="lnBad" d="M321 72 h14 l8 8 v14 l-8 8 h-14 l-8 -8 v-14 z" fill="none"/>
<text x="328" y="118">Hook, deny rule</text>
<text x="328" y="150" font-size="10.5" class="badT">CLAUDE.md không cứng</text>
</a>
<line class="lnAcc" x1="380" y1="95" x2="402" y2="95" marker-end="url(#caAcc)"/>
<a :href="$withBase('/ai/coding-agents#fresh-reviewer')" style="text-decoration:none">
<rect class="box" x="404" y="60" width="104" height="70" rx="8"/>
<circle class="boxAcc" cx="418" cy="60" r="10"/><text x="418" y="64.5" font-size="12" font-weight="700" class="accT">4</text>
<path class="ln" d="M440 86 q16 -14 32 0 q-16 14 -32 0 z" fill="none"/><circle class="boxAcc" cx="456" cy="86" r="4"/>
<text x="456" y="118">Reviewer mới</text>
<text x="466" y="48" font-size="10.5" class="badT">cùng context, cùng mù</text>
</a>
<line class="lnAcc" x1="508" y1="95" x2="530" y2="95" marker-end="url(#caAcc)"/>
<a :href="$withBase('/ai/coding-agents#risk-gates')" style="text-decoration:none">
<rect class="box" x="532" y="60" width="104" height="70" rx="8"/>
<circle class="boxAcc" cx="546" cy="60" r="10"/><text x="546" y="64.5" font-size="12" font-weight="700" class="accT">5</text>
<rect class="ln" x="574" y="70" width="20" height="28" rx="2" fill="none"/><circle class="boxAcc" cx="589" cy="85" r="2"/>
<text x="584" y="118">Cổng prod</text>
<text x="584" y="150" font-size="10.5" class="badT">tự merge vào main</text>
</a>
<path class="lnAcc" d="M72 130 V220 H228" fill="none" marker-end="url(#caAcc)"/>
<path class="lnAcc" d="M456 130 V220 H432" fill="none" marker-end="url(#caAcc)"/>
<text x="80" y="185" font-size="10.5" text-anchor="start" class="muted">đọc plan</text>
<text x="464" y="185" font-size="10.5" text-anchor="start" class="muted">đọc diff</text>
<a :href="$withBase('/ai/coding-agents#skill-formation')" style="text-decoration:none">
<rect class="boxOk" x="230" y="200" width="200" height="40" rx="8"/>
<text x="330" y="225" font-size="13" font-weight="700">Nhân hiểu code</text>
<text x="330" y="258" font-size="10.5" class="badT">giao hết: hiểu kém đi</text>
</a>
</g>
</svg>
</div>

::: details Câu hỏi thường gặp
- How do you control a coding agent like Claude Code or Codex?
- Giao việc code cho agent mà vẫn kiểm soát được thế nào?
- What layers of verification should an AI coding workflow have?
- Kiểm soát agent là kiểm soát cái gì?
:::

## 1. Vấn đề: agent nói "xong" mà thật ra chưa xong {#problem}

**Agent dừng khi việc trông có vẻ xong, nên nếu nó không có gì để kiểm thì "trông có vẻ xong" là tất cả những gì nó dựa vào, và người giao việc trở thành bộ test.**

Đây là nhận xét gần như nguyên văn trong hướng dẫn best practices của Claude Code. Trên site này nó hiện ra rất cụ thể: Codex viết xong ba trang transaction, resilience và cache, nhưng đường nối trong SVG không chạm mép khối, và trang resilience chưa đi theo thang tiến hoá như trang mẫu. Không check nào bắt được hai lỗi đó, nên chúng chỉ lộ ra khi Claude review và Nhân mở trang (mục 10 của `AGENTS.md` ghi lại vòng sửa này).

Hướng dẫn chia cách kiểm soát thành hai loại, và cả trang này suy ra từ đó:

- **Không tất định**: prompt, `CLAUDE.md`, `AGENTS.md`, skill. Model đọc rồi tự quyết, thường làm theo nhưng không có gì bảo đảm.
- **Tất định**: hook, deny rule, managed setting, test, CI. Phần mềm chạy chúng mỗi lần, bất kể model nghĩ gì.

::: details Câu hỏi thường gặp
- Why does a coding agent say it's done when it isn't?
- Vì sao agent báo xong mà vẫn còn lỗi?
- What is the difference between instructions and enforcement for agents?
- CLAUDE.md có bắt agent làm theo được không?
:::

## 2. Duyệt plan trước khi code: sửa hướng khi còn rẻ {#plan-first}

**Sai ở plan thì mọi dòng code sau đều đúng theo một hướng sai, nên đọc và sửa plan trước khi agent sửa file là lớp kiểm chứng rẻ nhất.**

Claude Code có *plan mode*: agent đọc file, chạy lệnh để tìm hiểu và viết plan, còn việc sửa file qua tool của nó bị chặn tới khi người duyệt. Bật bằng `Shift+Tab`, `/plan` trước một prompt, hoặc `claude --permission-mode plan`. Duyệt xong, session chuyển sang mode Nhân chọn (auto hoặc duyệt từng lần sửa) và bắt đầu code.

- Plan tốt nói rõ "xong trông thế nào": file nào đổi, test nào phải xanh, cái gì không được đụng. Hướng dẫn gợi ý để agent phỏng vấn Nhân tới khi viết được `SPEC.md`, rồi mở session mới để code từ spec đó.
- Trên site này, mục 8 và 10 của `AGENTS.md` đóng vai plan: trang nào, nguồn nào, ví dụ xuyên trang nào, thứ gì không lặp lại. Codex code theo nó, Claude review theo nó.
- Plan mode không phải hàng rào tuyệt đối: lệnh shell chạy lúc lập plan vẫn có thể sửa file.

::: details Câu hỏi thường gặp
- What is plan mode in Claude Code?
- Vì sao nên duyệt plan trước khi agent code?
- What should a good plan for an agent contain?
- Plan mode có chặn hết mọi thay đổi file không?
:::

## 3. Thứ chạy được, trả pass hoặc fail: để agent tự đóng vòng {#checks}

**Khi agent có một thứ chạy được và trả pass hoặc fail, nó tự sửa, tự chạy lại và chỉ dừng khi check xanh, nên người không phải đứng xem từng bước.**

Check có thể là file test, exit code của build, linter, script so output với fixture, hay ảnh chụp trình duyệt đặt cạnh mockup. Ở site này có hai check như vậy: `node scripts/check-links.mjs` (link và anchor có tồn tại không) và `meeta_check.py` (mỗi heading có slug, TL;DR, câu hỏi thường gặp không). Với PayoutHub, đó là `dotnet build` và `dotnet test` của hai project test.

Mức ép buộc đi từ lỏng tới chặt: ghi lệnh vào `CLAUDE.md` để agent tự chạy; đặt `/goal` để một model khác kiểm điều kiện sau mỗi lượt; hoặc gắn `Stop` hook để chính phần mềm chạy check và đẩy agent quay lại làm khi check đỏ.

```json
{
  "hooks": {
    "Stop": [
      { "hooks": [ { "type": "command", "command": "dotnet test 1>&2 || exit 2" } ] }
    ]
  }
}
```

- Exit code 2 chặn việc dừng; nội dung stderr được gửi lại cho agent làm lý do.
- Đòi **bằng chứng**: lệnh đã chạy và output của nó. Câu "all tests pass" một mình nói rất ít.
- Check chỉ bắt được thứ nó đo. Lỗi SVG lệch ở mục 1 không có check nào, nên vẫn cần lớp review.

::: details Câu hỏi thường gặp
- How do you let a coding agent verify its own work?
- Cho agent tự kiểm việc của nó bằng gì?
- What is a Stop hook in Claude Code?
- Vì sao phải đòi output thay vì tin "all tests pass"?
- Check nào phù hợp cho một API .NET?
:::

## 4. Luật cứng: hook và deny rule chạy dù model nghĩ gì {#hard-rules}

**Một dòng trong `CLAUDE.md` là lời khuyên mà model được phép cân nhắc bỏ qua, nên luật không có ngoại lệ phải chuyển thành hook hoặc deny rule do phần mềm áp dụng.**

Hướng dẫn nói thẳng: viết in hoa, thêm IMPORTANT cũng không đổi bản chất. Nếu một dòng cứ bị bỏ qua dù đã nhấn mạnh, dòng đó thuộc về hook. Chiều ngược lại cũng đúng: hook cho thứ chỉ là sở thích thì nên xoá và để model tự quyết.

- **Hook** chạy lệnh của mình ở điểm cố định: trước hoặc sau một tool, khi agent định dừng. Repo này có sẵn một cái: `PostToolUse` chạy `pnpm -s format` sau mỗi lần `Edit`/`Write`, nên format đúng dù agent có nhớ hay không. `PreToolUse` thoát với code 2 thì chặn được thao tác, ví dụ sửa thư mục `src/` mà `AGENTS.md` cấm.
- **Deny rule** trong `permissions` có hiệu lực ở mọi permission mode, kể cả auto và `bypassPermissions`: `"deny": ["Read(./.env)"]`.
- Rule khớp lời gọi tool, không khớp ý định: deny `Read` không chặn một script tự mở file đó. Muốn giới hạn ở mức OS thì bật sandbox.
- Giữ bộ luật cứng nhỏ, vì mỗi luật đôi khi chặn nhầm và phải có người bảo trì.

::: details Câu hỏi thường gặp
- When should a rule be a hook instead of a CLAUDE.md line?
- Hook và deny rule khác CLAUDE.md ở đâu?
- Do deny rules apply in auto mode?
- Deny rule có chặn được script tự đọc file không?
:::

## 5. Reviewer có context mới: người không thấy cách code được viết {#fresh-reviewer}

**Agent vừa viết code mang theo mọi giả định nó đã có khi viết, nên reviewer chạy trong context mới, chưa thấy cuộc trò chuyện, nhìn ra những chỗ người viết không thể nhìn ra.**

Claude Code làm việc này bằng `/code-review` (review diff trong một subagent chưa thấy cuộc trò chuyện) hoặc một subagent tự định nghĩa chỉ có tool `Read, Grep, Glob`, tức reviewer không sửa được gì, và giới hạn đó do phần mềm áp chứ không do prompt xin.

- Review **theo spec**, không review chung chung: "so diff với `SPEC.md`, kiểm từng yêu cầu đã làm và edge case đã có test, bỏ qua style". Reviewer được bảo tìm lỗi thì luôn tìm ra *cái gì đó*; sửa hết mọi góp ý thì code dày thêm lớp trừu tượng vô ích.
- Subagent mặc định là cùng model hoặc model nhỏ hơn: được thêm một đôi mắt mới, không được câu trả lời thông minh hơn.
- Ở site này, reviewer là Claude đọc trang Codex viết theo `AGENTS.md`. Hai vòng review (mục 10 và 11 của file đó) bắt được thang tiến hoá bị thiếu và đường nối SVG lệch, thứ check tự động không thấy.

::: details Câu hỏi thường gặp
- Why use a fresh-context reviewer for AI-written code?
- Reviewer có context mới là gì?
- How do you stop an AI reviewer from nitpicking style?
- Agent tự review code của nó có đủ không?
:::

## 6. Tự động theo rủi ro, người giữ cổng prod {#risk-gates}

**Mức tự động nên đi theo hậu quả của một lần sai, nên việc dễ hoàn tác cho agent chạy một mình, còn thứ không lấy lại được (merge, deploy, migration) có người duyệt ở cuối.**

Hướng dẫn chạy agent không người trông đặt năm câu hỏi: agent có biết xong trông thế nào; có tự kiểm được không; được đụng vào đâu (permission, sandbox, worktree, branch duy nhất được push); cái gì dừng nó (`--max-turns`, `--max-budget-usd`); và kết quả đi đâu, ai ký duyệt.

- Auto mode dùng một model phân loại để chặn thứ nguy hiểm như deploy production, force push, `curl | bash`. Nó là phán đoán nên có thể sai; "không bao giờ" phải nằm trong deny rule.
- Site này áp đúng mẫu đó: Codex chỉ push vào `codex/roadmap-pages`, không merge vào `main`, Claude review rồi mới đưa vào. Branch là ranh giới hoàn tác được; `main` là cổng.
- Với PayoutHub, code sinh ra có thể chạy auto trên branch và CI, nhưng migration DB và thay đổi logic trả tiền nên có người đọc trước khi merge (nhận định), vì sai ở đó là [trả tiền hai lần](/architecture/resilience#retry).

::: details Câu hỏi thường gặp
- How much should you let an agent do unattended?
- Mức tự động cho agent chọn theo gì?
- Who should approve merges and deploys from an agent?
- Chạy agent qua đêm cần chuẩn bị gì?
- Auto mode có đủ để chặn deploy production không?
:::

## 7. Giao hết thì hiểu code kém đi: Nhân vẫn đọc code vì sao {#skill-formation}

**Người giao toàn bộ việc cho AI xong việc nhanh hơn một chút nhưng hiểu code kém hơn rõ rệt, còn người dùng AI để hỏi và tự hiểu thì giữ được hiểu biết, nên cách tham gia quan trọng hơn việc có dùng AI hay không.**

Nghiên cứu của Anthropic (Shen và Tamkin, 2026) cho 52 developer học một thư viện async Python mới (Trio), nửa có AI hỗ trợ. Nhóm có AI làm bài kiểm tra kém hơn 15,4% (4,15 trên 27 điểm), chênh lớn nhất ở câu hỏi debug, và không nhanh hơn có ý nghĩa thống kê. Trong nhóm có AI, ba kiểu dùng có điểm thấp (dưới 40%): giao hết, dựa dần vào AI, nhờ AI debug lặp đi lặp lại. Ba kiểu có điểm cao (từ 65%): sinh code rồi tự đọc hiểu, hỏi code kèm giải thích, chỉ hỏi khái niệm.

- Đây là lý do Nhân vẫn đọc plan và diff dù có đồng nghiệp cho là thừa: người còn hiểu code mới debug được khi agent sai, và mới giải thích được trong phỏng vấn.
- DORA 2024 ghi nhận một chiều khác: mỗi 25% tăng mức dùng AI **đi kèm** chất lượng tài liệu +7,5%, tốc độ review +3,1%, nhưng throughput giao hàng ước tính −1,5% và độ ổn định −7,2%. Đây là tương quan trên khảo sát, không chứng minh AI gây ra.
- Với PayoutHub, luật "Nhân tự viết code" trong `CLAUDE.md` là cách áp kết quả này: AI giải thích và review, không viết thay (nhận định).

::: details Câu hỏi thường gặp
- Does using AI for coding hurt skill development?
- Dùng AI viết code có làm mình kém đi không?
- Vì sao vẫn nên review code agent viết?
- What does the DORA 2024 report say about AI adoption?
- Dùng AI thế nào để vẫn học được?
:::

## 8. Trade-off: mỗi lớp tốn gì và khi nào bỏ được {#trade-offs}

**Mỗi lớp kiểm chứng bắt một kiểu sai và tốn một thứ khác nhau, nên chọn lớp theo kiểu sai mình thật sự gặp, không bật hết cho mọi việc.**

- Plan tốn thời gian của người ở đầu; với việc đổi tên vài file thì bỏ qua được, với tính năng mới thì rẻ hơn sửa sau.
- Check tự động rẻ khi chạy nhưng chỉ bắt thứ nó đo; check thiếu thì agent "xanh" mà vẫn sai.
- Hook và deny rule chắc chắn nhưng đôi khi chặn nhầm; giữ cho số ít luật không có ngoại lệ.
- Reviewer subagent tốn token và có khi chậm hơn vì phải tự gom lại context. Cổng người duyệt tốn thời gian người, nhưng là lớp duy nhất giữ được hiểu biết của người đó về code.

::: details Câu hỏi thường gặp
- Which verification layers are worth it for small tasks?
- Việc nhỏ có cần đủ năm lớp không?
- What does each control layer cost?
- Khi nào bỏ plan được?
:::

## Câu hỏi phỏng vấn về giao việc cho coding agent {#interview}

**Các câu dưới hỏi cách kiểm soát agent và cách giữ chất lượng khi dùng AI để code.**

### Bạn kiểm soát chất lượng code do AI agent viết thế nào? {#control-agent}

::: tip Trả lời nhanh
Xếp lớp: [plan được duyệt](#plan-first), [check pass/fail](#checks), [luật cứng](#hard-rules), [reviewer context mới](#fresh-reviewer), [người giữ cổng merge và deploy](#risk-gates).
:::

::: details Câu trả lời mẫu (English)
- Control means layered verification, not trusting the agent.
- Approve a plan with a definition of done.
- Give it a pass/fail check and ask for the output as evidence.
- Enforce zero-exception rules with hooks and deny rules.
- Fresh-context review against the spec; a human approves merges.
:::

::: warning Bẫy & follow-up
"Viết vào CLAUDE.md là đủ chưa?" Chưa: đó là lời khuyên, model có thể bỏ qua. Luật cứng phải là hook hoặc deny rule.
:::

::: details Câu hỏi thường gặp
- How do you keep AI-generated code quality high?
- Kiểm soát code AI viết thế nào?
- What guardrails do you put around coding agents?
:::

### Dùng AI có làm developer kém đi không? {#ai-skill-q}

::: tip Trả lời nhanh
Giao hết thì hiểu code kém đi, nhất là kỹ năng debug; hỏi để hiểu thì giữ được. Xem [Giao hết thì hiểu code kém đi](#skill-formation).
:::

::: details Câu trả lời mẫu (English)
- A randomized study found lower comprehension with full delegation, biggest gap in debugging.
- Engaged patterns, like asking for explanations, kept scores high.
- So I keep reading plans and diffs even when the agent writes the code.
- DORA 2024 shows correlations only, not causation.
:::

::: warning Bẫy & follow-up
Đừng nói "nghiên cứu chứng minh AI làm giảm năng suất": nghiên cứu đo việc học thư viện mới, còn DORA chỉ là tương quan.
:::

::: details Câu hỏi thường gặp
- Does AI make developers worse?
- AI có làm mình mất kỹ năng code không?
- How do you use AI without losing skills?
:::

## Tự kiểm tra: giao việc code cho agent {#self-check}

**Mỗi câu dưới có đáp án suy ra từ các mục trên trang.**

`CLAUDE.md` ghi "không sửa thư mục `src/`" bằng chữ in hoa, nhưng agent vẫn sửa một lần. Thêm chữ IMPORTANT có chữa được không?

::: details Đáp án
Không chắc chắn, vì `CLAUDE.md` là lời khuyên mà model tự cân nhắc. Chuyển thành `PreToolUse` hook thoát code 2 hoặc deny rule `Edit(./src/**)`. Xem [Luật cứng](#hard-rules).
:::

Agent báo "đã chạy test, tất cả pass" cho một thay đổi ở PayoutHub. Nhân nên đòi thêm gì?

::: details Đáp án
Lệnh đã chạy và output của nó, hoặc một `Stop` hook chạy `dotnet test` để phần mềm tự kiểm. Xem [Thứ chạy được, trả pass hoặc fail](#checks).
:::

Vì sao để chính agent vừa viết code tự review lại thường bỏ sót lỗi?

::: details Đáp án
Nó mang theo cùng giả định đã dùng khi viết. Reviewer chạy trong context mới, review theo spec, mới thấy chỗ lệch. Xem [Reviewer có context mới](#fresh-reviewer).
:::

## Nguồn {#sources}

- [Claude Code · Best practices](https://code.claude.com/docs/en/best-practices): tất định và không tất định, check pass/fail, `Stop` hook, đòi bằng chứng, luật cứng bằng hook và deny rule, reviewer subagent, năm câu hỏi trước khi chạy không người trông.
- [Claude Code · Permission modes](https://code.claude.com/docs/en/permission-modes): plan mode, cách bật, các mode sau khi duyệt plan, auto mode.
- [Claude Code · Hooks](https://code.claude.com/docs/en/hooks): sự kiện `PreToolUse`, `PostToolUse`, `Stop`, exit code 2.
- [Claude Code · Permissions](https://code.claude.com/docs/en/permissions): allow, ask, deny; deny có hiệu lực ở mọi mode.
- [Shen, Tamkin · How AI Impacts Skill Formation (arXiv 2601.20245)](https://arxiv.org/abs/2601.20245) và [bài tóm tắt của Anthropic](https://www.anthropic.com/research/AI-assistance-coding-skills): 52 người, Trio, chênh 15,4%, sáu kiểu dùng AI.
- [Google Cloud · Announcing the 2024 DORA report](https://cloud.google.com/blog/products/devops-sre/announcing-the-2024-dora-report): các con số đi kèm 25% tăng mức dùng AI, ghi là tương quan và ước tính.
