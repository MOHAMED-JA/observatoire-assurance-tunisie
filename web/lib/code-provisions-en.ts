// Fiches du code des assurances en anglais, par numéro d'article (mêmes règles : résumé, jamais une traduction officielle).
// Les extraits cités restent dans la langue du texte officiel ; tests/unit/code-provisions.test.ts vérifie que chaque fiche est traduite.
export interface ProvisionEn { titre: string; texte: string; delais?: [quoi: string, delai: string][] }

export const PROVISIONS_EN: Record<string, ProvisionEn> = {
  "2": {
    titre: "A readable contract, signed changes",
    texte: "The contract is written in clearly visible type. Any change goes through an endorsement signed by both parties. While waiting for the contract, a cover note can already bind the insurer and the insured.",
  },
  "8": {
    titre: "Lying about the risk can void the contract",
    texte: "A deliberate omission or false statement voids the contract, but it is up to the insurer to prove bad faith. If the error is unintentional: before a claim, the insurer may terminate, unless the insured accepts a higher premium; after a claim, it reduces the compensation in proportion to the premium paid.",
    delais: [["Unintentional error found before a claim: the insurer may terminate, after notice", "10 days"]],
  },
  "12": {
    titre: "Clauses that are worth nothing",
    texte: "The following are void: a nullity, forfeiture or exclusion not written in very visible type; loss of cover for a mere delay in informing the authorities or handing over documents; and general loss of cover for breaking a law, except for an intentional crime or offence.",
  },
  "43": {
    titre: "Insurance offered by an organisation for its own benefit",
    texte: "When an organisation offers, by agreement with an insurer, insurance of which it is itself the beneficiary, it must give the insured a notice: name and address of the insurer, duration, risks covered and risks excluded.",
  },
  "11": {
    titre: "Unpaid premium: first a letter, then suspension",
    texte: "Cover does not stop on the day payment is missed. The insurer must send a formal notice by registered letter; the suspension starts afterwards, then the insurer may terminate or go to court. If the insured pays the arrears, the contract resumes the next day.",
    delais: [["Unpaid premium: the suspension takes effect after the formal notice is sent", "20 days"], ["Premium still unpaid: the insurer may terminate, after those 20 days", "10 days"]],
  },
  "9": {
    titre: "When the risk changes, so does the premium",
    texte: "If the risk increases, in a case provided for in the contract, the insurer may raise the premium; if the insured refuses, it may terminate. If the risk decreases, the insured may ask for a reduction and, if refused, terminate. An insurer that goes on collecting premiums while aware of the increased risk can no longer rely on it.",
    delais: [["Premium increase or reduction refused: termination, after notice", "30 days"]],
  },
  "5": {
    titre: "Ending your contract each year",
    texte: "If the contract lasts more than a year, the insured may end it at each annual renewal date, provided notice is given in time: through a bailiff, by registered letter with acknowledgement of receipt, by any other means set out in the contract, or by a statement made at the insurer's offices against a receipt. Life insurance follows its own rules.",
    delais: [["Annual termination: give notice before the renewal date", "At least 2 months"]],
  },
  "22": {
    titre: "Sale of the car, death of the insured",
    texte: "On death or on sale of the property, the insurance continues for the heir or the buyer. The exception is a vehicle that is sold: its contract is suspended, then terminated automatically, unless the insurer and the buyer agree otherwise. The seller must give the insurer the date of sale by registered letter. The suspension cannot be used against the victims of an accident.",
    delais: [["Vehicle sold: contract suspended after the sale", "10 days"], ["Vehicle sold: contract terminated after the sale, without an agreement", "2 months"]],
  },
  "7": {
    titre: "Report in time",
    texte: "The insured must pay the premium, answer the risk form honestly, report any change and report every loss. These time limits can be extended by mutual agreement. Force majeure protects an insured who proves that they could not report in time. For life insurance, only the duty to answer honestly applies.",
    delais: [["Report a loss to the insurer", "5 working days"], ["Report a theft", "2 working days"], ["Report the death of livestock", "24 hours"], ["Report a new circumstance that changes the risk", "8 days"]],
  },
  "18": {
    titre: "Two policies for the same risk",
    texte: "Anyone who insures the same thing against the same risk with several insurers must tell each of them at once, with the name of the other insurer and the sum insured. Without fraud, all the contracts are valid, each for its share, without exceeding the value of the property.",
  },
  "10": {
    titre: "The insurer must pay within the agreed time",
    texte: "Compensation is due within the time set in the contract, up to the sum insured. If it is late, interest at the legal rate runs automatically. Even when reinsured, the insurer alone remains liable to the insured.",
  },
  "16": {
    titre: "Insurance repairs, it does not enrich",
    texte: "Compensation does not exceed the value of the property at the time of the loss. Losses due to a defect in the property itself are not borne by the insurer.",
  },
  "17": {
    titre: "Under-insured property: the average rule",
    texte: "If the contract says so and the property is worth more than the sum covered, the insured bears part of the damage. The insurer must then attach to the contract a notice explaining this rule.",
  },
  "26": {
    titre: "The victim can turn directly to the insurer",
    texte: "The injured third party can act directly against the insurer of the person liable, up to the amount of their damage and of the cover set in the contract.",
  },
  "13": {
    titre: "Which court has jurisdiction?",
    texte: "An insured who brings an action has the choice: the court of their home, of the insurer's address, of the place where the insured movable property is, or of the place of the damage. The insurer, however, must go to the court of the insured's home. For a building, it is the court of the place where it stands.",
  },
  "14": {
    titre: "Two years to act",
    texte: "After this time, an action arising from the insurance contract is time-barred. It runs from the event, or from the day the person learned of the loss if they prove that they did not know of it. When a third party claims against the insured, it runs from that third party's court action or compensation.",
    delais: [["Go to court over an insurance contract", "2 years"]],
  },
  "15": {
    titre: "A registered letter stops the clock",
    texte: "The time limit is interrupted by the appointment of an expert after a loss, or by a registered letter with acknowledgement of receipt: from the insured claiming compensation, or from the insurer claiming the premium.",
  },
  "32": {
    titre: "Group insurance: a notice for every member",
    texte: "The policyholder, for example the employer, must give each member a notice written by the insurer and inform them in writing of any change. It can exclude a member only if the link between them is broken or if the member stops paying. Benefits already acquired remain due.",
  },
  "36": {
    titre: "No death cover on another person without their consent",
    texte: "Death insurance taken out by a third party on a person's life is void if that person did not consent in writing before it was taken out.",
  },
  "39": {
    titre: "The beneficiary has a right of their own",
    texte: "The person named in the contract receives the agreed sums directly. If the contract refers to “the heirs” without naming them, each receives according to their share of the estate. Renouncing the estate does not mean losing the insurance.",
  },
  "41": {
    titre: "Life insurance: you can stop paying",
    texte: "The insurer cannot sue the insured for life insurance premiums: stopping payment only leads to termination or reduction of the contract. For some death policies, including whole life, it can only reduce the capital or annuity once three annual premiums have been paid.",
  },
  "42": {
    titre: "Surrender is a right",
    texte: "In life insurance, the insurer must accept the surrender of the contract when the policyholder asks for it. Term life insurance does not give this right.",
  },
  "110": {
    titre: "Motor insurance is compulsory",
    texte: "Anyone who may be held liable for the use of a motor vehicle on land must insure it. Each trailer is insured separately, whether hitched or not.",
  },
  "112": {
    titre: "Refusal to insure: the Central Rating Bureau",
    texte: "An insurer licensed for motor must provide the compulsory insurance. If it does not answer, its silence counts as a refusal. The person refused then applies to the Central Rating Bureau (Bureau central de tarification), by registered letter or any written means; it sets the premium and the insurer has to provide cover.",
    delais: [["Request for motor insurance left unanswered: counts as a refusal", "More than 10 days"]],
  },
  "113": {
    titre: "No forced add-ons (113 bis)",
    texte: "The insurer cannot demand the purchase of other covers in return for accepting compulsory motor insurance. The fine runs from 5,000 to 30,000 dinars for the company, and from 1,000 to 10,000 dinars for the intermediary at fault. Article 113 bis is found right after article 113.",
  },
  "115": {
    titre: "Driving without insurance is an offence",
    texte: "The penalty is a fine of 100 to 1,000 dinars and a prison sentence of sixteen days to three months, or one of the two. The fine is doubled for a repeat offence.",
  },
  "117": {
    titre: "What compulsory insurance does not cover",
    texte: "It covers damage caused to others, people and property. It does not cover, among other things, damage suffered by the driver, by the thief of the vehicle and their accomplices, or damage due to loading or unloading.",
  },
  "118": {
    titre: "Without a valid licence, cover can fall away",
    texte: "The contract may exclude three cases: the driver is not of the required age; the driver has no valid licence; people are carried without respecting the safety rules, for their own damage.",
  },
  "119": {
    titre: "The victim is paid, even if the insured is at fault",
    texte: "The insurer cannot use against the victim either the reduction of compensation for an inaccurate statement (article 8) or a forfeiture. It pays, then can turn against the insured.",
  },
  "122": {
    titre: "Victims are compensated despite their own fault",
    texte: "The victim's fault cannot be held against them for bodily injury, unless they wanted their injury or committed a serious, unjustifiable fault. The driver is compensated according to their share of liability (article 123).",
  },
  "148": {
    titre: "Bodily injury: ask for an out-of-court settlement",
    texte: "The victim, or those entitled through them, can send an out-of-court claim after receiving the investigation report. The insurer must then make an offer. The time limit is suspended while the file is incomplete (articles 152 to 156).",
    delais: [["Bodily injury: out-of-court claim, after receiving the report", "1 month"], ["Bodily injury: the insurer's offer, after the claim", "6 months at most"]],
  },
  "160": {
    titre: "Agreement signed: payment within thirty days",
    texte: "After the settlement report, the insurer has thirty days to pay. Beyond that, the agreement can be made enforceable by the president of the court and interest runs at the legal rate increased by half.",
    delais: [["Bodily injury: payment, after the settlement", "30 days at most"]],
  },
  "125": {
    titre: "Road accident: three years to act",
    texte: "Actions arising from a road accident are time-barred after three years, from the day the victim knows of their damage or who caused it. That is one year more than for the insurance contract (article 14).",
    delais: [["Go to court after a road accident", "3 years"]],
  },
  "173": {
    titre: "Unknown or uninsured driver: the victims' guarantee",
    texte: "If the person responsible for the accident is unknown or uninsured, the victim sends a claim for compensation, by registered letter or any written means, to the victims' guarantee scheme. After the time limit, the right is lost. The victim must be Tunisian, live in Tunisia or come from a State linked to Tunisia by a reciprocity agreement.",
    delais: [["Unknown or uninsured driver: apply to the victims' guarantee", "3 years"]],
  },
  "95": {
    titre: "One contract per building site, before it opens",
    texte: "The project owner insures the liability of everyone involved through a single contract, signed before the site opens, and withholds from each their share of the premium. A person building their own home or that of their family is not concerned (article 99). A breach costs from 5,000 to 50,000 dinars (article 100).",
  },
  "98": {
    titre: "Repair first, look for who is liable later",
    texte: "The insurer pays for the repairs before any search for liability, except for damage limited to waterproofing. If the amount is disputed, it pays 75% of the expert's valuation within the same time, pending the court's decision.",
    delais: [["Construction: compensation, after the expert has recorded the damage", "100 days"]],
  },
  "69": {
    titre: "Broker or agent: who works for whom?",
    texte: "The broker acts for the insured and is answerable to them; they choose the companies freely. The agent concludes contracts in the name of one or more insurance companies. Life insurance producers, banks and the Post Office can also offer contracts.",
  },
  "70": {
    titre: "A professional card and a register",
    texte: "Brokers, agents and life insurance producers must hold a professional card and be entered in the register kept by the CGA. Banks, microfinance institutions and the Post Office are exempt.",
  },
  "50": {
    titre: "No business without a licence",
    texte: "An insurance company must be licensed by the Minister of Finance, on the advice of the CGA, class by class. The business plan, the resources, the qualifications of the managers and the capital structure are examined.",
    delais: [["Decision on licensing a company, once the file is complete", "4 months"]],
  },
  "178": {
    titre: "The CGA protects the insured",
    texte: "The General Insurance Committee watches over the rights of policyholders and beneficiaries, the financial soundness of insurance and reinsurance companies and their ability to meet their commitments.",
  },
  "201": {
    titre: "Takaful, organised mutual help",
    texte: "Members pay a contribution, as a donation, into a common fund that pays the compensation. This fund is entirely separate from the accounts of the company, which manages it for a fee.",
  },
  "202": {
    titre: "Takaful or conventional, not both",
    texte: "A company cannot carry on both conventional insurance and takaful insurance. The rule also applies to insurance agents (article 204).",
  },
  "211": {
    titre: "The surplus goes back to the members",
    texte: "The insurance surplus is distributed to the members; no profit can be drawn from it for the shareholders. At least 30% of the annual surplus first goes into an equalisation reserve (article 212). If the fund is in deficit, the company lends to it without interest (article 213).",
  },
};
