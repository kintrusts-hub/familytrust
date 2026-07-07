// Static, reviewed field explanations shown on hover (components/helper-text.tsx).
// Previously generated live per-request via Claude (see git history) — moved to
// static text since the prompt never varied per user (no personalization, ever),
// so live generation only added cost, latency, and an Anthropic-API dependency
// for content that's identical every time. Review/edit this text directly rather
// than regenerating it; keep it general and non-personalized (UPL guardrail,
// TECHNICAL_SPEC.md §0 / WILLS_REQUIREMENTS.md §3) if it's ever changed.
export const HELPER_TEXT: Record<string, string> = {
  testator_full_name:
    "A will asks for your full legal name and current address to clearly identify who is making the will and to avoid confusion with others who might have a similar name. This helps ensure the document is legally recognized as belonging to you and can be properly enforced after your death. It also creates a record tying the document to a specific point in time and place.",
  testator_address:
    "A will typically includes the maker's current address to clearly identify who is making the will and to help establish which state's or jurisdiction's laws apply to it. It also helps courts and family members confirm the document belongs to the correct person, especially if there are others with similar names. This isn't legal advice—just a general explanation of why that field commonly appears.",
  executor_selection:
    "An executor is the person responsible for managing your estate after you pass away — this includes filing paperwork with the court, paying any debts or taxes, and distributing your remaining assets to beneficiaries according to your will. When choosing one, people commonly consider trustworthiness, organizational skills, and willingness to take on the role, since it can involve significant time and responsibility. It's also wise to pick someone who lives reasonably nearby and to name a backup in case your first choice is unable or unwilling to serve.",
  executor_alternate:
    "A will names an alternate executor in case the primary executor is unable or unwilling to serve when the time comes — for example, if they've passed away, become incapacitated, or simply decline the role. Having a backup named ensures the estate can still be administered smoothly without needing court intervention to appoint someone new. It's a simple way to keep your wishes on track even if circumstances change.",
  executor_address:
    "An executor address is requested because courts, financial institutions, and other parties need a reliable way to contact the person responsible for administering the estate. It also helps establish the executor's identity and residency, which can matter for legal purposes in some jurisdictions. Keeping this information current ensures the probate process can move forward smoothly without delays in locating the executor.",
  guardian_selection:
    "A guardian is the person who would raise any minor children if neither parent is able to. Naming one in your will lets a court know who you trust with that responsibility, rather than leaving the decision entirely up to a judge. People commonly consider someone who shares their values, is willing to take on the role, and is able to provide a stable home.",
  guardian_alternate:
    "A will can name an alternate guardian in case the primary choice is unable or unwilling to serve when the time comes. Having a backup named helps ensure minor children are cared for by someone you've chosen rather than leaving that decision to a court without guidance.",
  guardian_address:
    "A guardian's address helps identify them clearly and gives the court a way to locate and contact them if the guardian designation is ever needed. Keeping this current helps the provision remain useful over time.",
  residuary_beneficiary:
    "The residuary beneficiary receives whatever is left of your estate after specific bequests, debts, and expenses are paid. Most wills name one so that nothing is left undecided — property not otherwise addressed passes under state intestacy law instead, which may not match what you'd have chosen.",
  specific_bequest:
    "A specific bequest is a particular item or amount of money left to a particular person or organization — for example, 'my grandmother's ring to my niece.' Anything not covered by a specific bequest passes to your residuary beneficiary instead.",
  relationship_label:
    "Stating someone's relationship to you (spouse, daughter, cousin, friend) isn't required by law in most states, but it helps courts and family members confirm exactly who you meant, especially if more than one person shares a similar name. For children specifically, many states protect a child who isn't clearly addressed in a will, so naming them explicitly — even just to leave them out on purpose — can help avoid disputes later. This is general information, not personalized legal advice.",
  marital_status:
    "A will typically states the maker's current marital status to help identify their family and, in many states, because a spouse can have specific legal rights (such as an elective share or homestead rights) regardless of what the will says. Most wills only describe the *current* marriage, if any — a former spouse generally isn't named, since most states automatically revoke any gift or appointment made to an ex-spouse once a divorce is final, regardless of the will's wording. This is general information, not personalized legal advice about your situation.",
  children_list:
    "Wills commonly list all of a person's children (from any relationship) so that no child is left looking like an accidental omission — many states presume a child who isn't mentioned at all was simply forgotten, and give them a share anyway unless the will shows otherwise. Marking a child as a minor also connects them to any guardian you've named. This is general information, not personalized legal advice.",
  pet_care:
    "A pet-care provision lets you name someone to take in and care for any pets you have when you pass away, and optionally leave instructions for their care. Pets are legally treated as property, so without a caretaker named, what happens to them is generally left for your executor and family to sort out informally rather than something the will controls directly.",
  disinheritance:
    "A will can explicitly state that a particular person is not meant to receive anything, rather than simply leaving them out. Naming someone you're intentionally excluding can help show a court the omission was deliberate rather than accidental — this matters most for children, since many states protect a child who isn't mentioned at all. This is general information, not personalized legal advice.",
  no_contest_clause:
    "A no-contest (or 'in terrorem') clause discourages a beneficiary from challenging the will in court by providing that they forfeit their gift if they do so and lose. Some states enforce these clauses fully, some only partially, and a few don't enforce them at all, so how much practical effect one has can vary by state. This is general information, not personalized legal advice.",
  digital_assets_clause:
    "A digital-assets clause authorizes your executor to access and manage online accounts and electronic communications after your death — email, cloud storage, social media, and similar accounts. Most states have adopted a version of the Revised Uniform Fiduciary Access to Digital Assets Act (RUFADAA), which generally requires this kind of authorization in the will before a provider will grant an executor access. This is general information, not personalized legal advice.",
  agent_selection:
    "An agent (sometimes called an attorney-in-fact) is the person you authorize to handle financial and legal matters on your behalf — banking, paying bills, managing property — under a power of attorney. Unlike an executor, an agent can act for you while you're alive, which is why people commonly choose someone they trust deeply and, often, someone who lives nearby or is otherwise easy to reach.",
  poa_powers:
    "A power of attorney typically spells out exactly which categories of financial matters your agent can act in, rather than granting open-ended authority. Selecting only the categories you actually want covered limits your agent's authority to those areas; leaving a category unchecked means your agent can't act in it on your behalf.",
  poa_durability:
    "A power of attorney can take effect immediately upon signing (a 'durable' power of attorney continues even if you later become incapacitated) or only spring into effect if you become incapacitated. An immediately-effective one avoids the delay and potential dispute involved in proving incapacity, but means your agent could act while you're still fully capable — a tradeoff worth thinking about based on how much you trust your agent. This is general information, not personalized legal advice.",
  hipaa_authorized_persons:
    "HIPAA generally prevents health care providers from sharing your medical information with anyone but you, even close family, without your written authorization. This form lets you name specific people — a spouse, adult child, or anyone else — who can get updates or records from your doctors, which is often needed quickly during a medical emergency rather than sorted out after the fact.",
  healthcare_agent_selection:
    "A health care agent (sometimes called a health care proxy) is the person you authorize to make medical decisions on your behalf if you're unable to make or communicate them yourself. People commonly choose someone who knows their values around medical care, is willing to advocate for those wishes even under pressure, and is realistically available when a decision needs to be made quickly.",
  healthcare_powers:
    "A health care power of attorney typically spells out which categories of medical decisions your agent can make, similar to how a financial power of attorney lists specific financial powers. Selecting only the categories you're comfortable with limits your agent's authority to those areas.",
  healthcare_poa_durability:
    "Unlike a financial power of attorney, which often takes effect immediately, a health care agent conventionally only steps in once you're unable to make or communicate your own medical decisions — since while you're able to, you'd simply speak for yourself. Some people prefer it take effect immediately anyway; this is general information, not personalized legal advice.",
  life_sustaining_treatment:
    "This preference only applies in specific circumstances — typically when a doctor has determined you have a terminal condition or are permanently unconscious, and treatment would only prolong dying rather than lead to recovery. It doesn't affect ordinary medical care outside those circumstances. Comfort and pain-relief care are generally provided regardless of what you choose here.",
  artificial_nutrition:
    "Artificial nutrition and hydration (a feeding tube or IV fluids) is sometimes treated as a separate decision from other life-sustaining treatment, since some people view it differently than mechanical ventilation or resuscitation. Stating a separate preference here avoids leaving that question to be inferred from your other answers.",
  organ_donation:
    "Organ and tissue donation preferences are sometimes also recorded with your state's driver's license registry or an organ donor registry — this document is one place to record that wish alongside your other health care preferences, but isn't a substitute for registering directly if your state offers that.",
  state_of_execution:
    "The state of execution is generally the state where you sign the will and where you're a resident — its laws govern how the will must be signed (e.g., how many witnesses) and how it's interpreted. If you move to a different state after signing, most wills remain valid, but it's worth having a local attorney confirm nothing about your state's requirements has changed. Changing this here updates which state's rules apply the next time you generate a draft — regenerate your documents after changing it.",
  grantor_selection:
    "The grantor (sometimes called the settlor) is the person creating the trust and, for a revocable living trust, is usually the same person contributing their own property into it. This vertical-slice trust builder supports a single grantor; a joint trust for a married couple isn't built yet.",
  trust_name:
    "Naming the trust (e.g., 'The Smith Family Trust') gives it an identity separate from you personally, which is what lets property be retitled into the trust's name rather than yours — the actual step (deeds, account retitling) that makes a trust work isn't included in this vertical slice yet.",
  trustee_initial:
    "The initial trustee manages trust property day to day while able to — for a revocable living trust, this is very commonly the grantor themselves, since the trust is really just a container the grantor still controls during their lifetime.",
  trustee_successor:
    "A successor trustee takes over managing the trust if the initial trustee dies, resigns, or becomes incapacitated — playing a similar role to an executor in a will, but for property already titled in the trust's name rather than the probate estate.",
  distribution_style:
    "Trusts can pay beneficiaries all at once, in stages tied to age, only for specific needs (health, education, maintenance, support), or entirely at the trustee's discretion. There's no single right answer — it often depends on a beneficiary's age, maturity, and how much oversight you want the trustee to have. This is general information, not personalized legal advice.",
  spendthrift_clause:
    "A spendthrift clause generally prevents a beneficiary from selling or borrowing against their future interest in the trust before they actually receive it, and can also help shield that interest from the beneficiary's creditors to the extent state law allows. Most trusts include one, since it costs the grantor nothing during their lifetime and adds a layer of protection for beneficiaries.",
  trust_asset_schedule:
    "This schedule is a description of the property you intend to hold in the trust — it records your intent in the document itself, but doesn't retitle anything by itself. A trust only actually controls property that has separately been transferred into its name (a deed for real estate, retitled account paperwork, etc.), which is why an unfunded trust is one of the most common ways DIY trusts fail in practice.",
};
