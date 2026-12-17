import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { legalDocuments } from "@/lib/db/schema";

export const legalDocumentKeys = ["privacy", "terms"] as const;
export type LegalDocumentKey = (typeof legalDocumentKeys)[number];

export type LegalDocument = {
  document: LegalDocumentKey;
  title: string;
  content: string;
  effectiveDate: string;
  version: string;
  updatedAt: Date | null;
};

type LegalDocumentDefault = Omit<LegalDocument, "updatedAt">;

const termsContent = `These Terms govern access to and use of Findhafi.com ("Findhafi", "we", "us" or "our"). By creating an account, posting a listing, submitting information or using the platform, you agree to these Terms. If you do not agree, do not use the platform.

## 1. What Findhafi provides

Findhafi is a digital platform that provides business and product listings, marketplace advertising, house-rental advertisements, procurement/tender administration, job advertising and recruitment-related connections. We generally connect users; we are not the seller, buyer, landlord, tenant, employer, job applicant, supplier or procuring entity.

## 2. Accounts and user responsibilities

- Provide accurate, current information and keep your login details secure.
- Use the platform lawfully and do not impersonate another person or organisation.
- Post only information, images and documents you are authorised to use.
- Do not publish false, misleading, discriminatory, fraudulent, defamatory, unlawful or infringing content.
- Promptly update or remove listings that are no longer accurate or available.

## 3. Marketplace and payments

Sellers are responsible for product descriptions, authenticity, quality, pricing, stock, warranties, delivery, receipts, returns and after-sales service. Buyers must check the seller and product details before paying. Buyers pay sellers directly through MTN MoMo, Airtel Money or bank transfer. Findhafi does not collect, hold, escrow or transfer marketplace purchase funds and is not a payment service provider. Users should confirm payment details directly with the intended seller and keep proof of payment.

Unless expressly stated in a separate written agreement, Findhafi does not guarantee a seller's performance, product condition, delivery or refund. Any commission or platform service fee must be disclosed before the relevant paid service is purchased.

## 4. Houses and property advertisements

Findhafi publishes property information and connects prospective tenants with landlords or agents. Findhafi does not own, inspect, lease, manage or guarantee any property and is not a party to a tenancy agreement. Landlords and agents must have authority to advertise the property and must provide accurate rent, location, availability, images and conditions. Prospective tenants should inspect the property, verify the advertiser and agree all terms directly before paying any deposit or rent.

## 5. Procurement and tender services

Where engaged in writing, Findhafi may administer a tender process, including publication of notices, bidder registration, secure receipt and storage of bids, bid-opening arrangements and records, administrative support to evaluation, communications and publication of an authorised award notice. The procuring entity remains responsible for the procurement, including the procurement method, eligibility requirements, specifications, evaluation criteria, appointment and independence of the evaluation committee, approval of decisions and contract award, except to the extent a task may lawfully be delegated in writing.

Findhafi will follow the procuring entity's written mandate, disclosed tender rules and under parties agreements. Findhafi's platform does not replace a legally required government procurement system or official procedure.

Bidders must submit complete and truthful bids before the stated deadline and must not collude, bribe, manipulate, access another bidder's information or interfere with the process. Confidential bids and evaluation records will be restricted to authorised persons. Findhafi may suspend a process or report suspected misconduct where required or authorised. No tender award is guaranteed by publication or submission through Findhafi.

## 6. Jobs and recruitment

Employers are responsible for the accuracy and lawfulness of job advertisements, selection criteria, employment conditions and recruitment decisions. Applicants are responsible for the accuracy of their CVs and supporting documents. Findhafi provides advertising and application-routing or administrative services; it does not employ applicants, guarantee vacancies or promise selection. Employers must handle applicant information lawfully and must not discriminate contrary to applicable law.

## 7. Advertising, fees and revenue

Findhafi may charge for standard or featured advertisements, business directory listings, premium placement, business subscriptions, marketplace promotion or agreed sales commissions, property advertisements, job and recruitment advertisements, tender publication and administration services, and other agreed digital services. Prices, duration, renewal, commission and applicable taxes will be shown or agreed before purchase. Findhafi may offer free listings or promotional periods and may change future prices with notice. A fee does not guarantee a sale, rental, job placement, bid success or contract award.

## 8. Content, moderation and suspension

Users retain responsibility for their content and grant Findhafi permission to host, display and promote it for operating the service. Findhafi may review, refuse, remove or restrict content or accounts where reasonably necessary for safety, accuracy, legal compliance, suspected fraud, non-payment or breach of these Terms. We may preserve records and cooperate with lawful requests from authorities.

## 9. Complaints and disputes

Users should first contact the other party directly for disputes about products, payment, delivery, property, employment or a tender, and may also report the issue to Findhafi at [Insert support email]. Findhafi may assist with communication but does not promise to resolve disputes or replace a court, regulator or procurement appeal body. Tender complaints must follow the procedure and deadlines stated in the tender documents and applicable law.

## 10. Liability and availability

Findhafi will exercise reasonable care in operating its platform but does not guarantee uninterrupted access, error-free content supplied by users, or the conduct or performance of third parties. To the extent permitted by law, Findhafi is not responsible for losses arising from users' independent transactions or decisions, inaccurate user listings, third-party payment services, property conditions, employer decisions or bidder outcomes. Nothing in these Terms excludes liability that cannot legally be excluded, including liability for Findhafi's own unlawful conduct, fraud or obligations imposed by law.

## 11. Intellectual property

Findhafi's website, branding, software and original content are protected by applicable intellectual-property laws. Users may not copy, exploit, reverse engineer or misuse them without permission. Users must ensure they have rights to all material they upload.

## 12. Privacy, changes and governing law

Use of personal information is explained in the Findhafi Privacy Policy, which forms part of these Terms. We may update these Terms by publishing a revised version and effective date. Continued use after the effective date means acceptance of the revised Terms, subject to applicable law. These Terms are governed by the laws of the Republic of Rwanda, and disputes fall within the jurisdiction of competent Rwandan courts, subject to mandatory statutory or sector-specific dispute procedures.

## 13. Contact

For questions, complaints or notices: ontopserved@gmail.com | +250788684086 | Kigali_Rwanda

> Important: These documents are a practical first draft, not a legal certification. Before launching tender-management services, obtain Rwandan legal advice on the scope of Findhafi's mandate, procurement-system requirements, bidder confidentiality, records and evaluation arrangements. Have both documents reviewed by a Rwandan lawyer.

## Key legal references

- Law No. 058/2021 relating to the Protection of Personal Data and Privacy.
- Other applicable Rwandan laws and regulations.`;

const privacyContent = `This Privacy Policy explains how Findhafi.com ("Findhafi", "we", "us" or "our") collects, uses, stores and shares personal information when you visit or use our website, accounts and related services. It is intended to operate in accordance with Rwanda's Law No. 058/2021 of 13 October 2021 relating to the Protection of Personal Data and Privacy and other applicable laws.

## 1. Information we collect

Depending on how you use Findhafi, we may collect:

- Identity and contact details, such as your name, telephone number, email address and account details.
- Business and listing information, including business names, products, prices, photographs and contact details.
- Property advertisement details, such as property location, rent, features and landlord or agent contact information.
- Procurement information, including tender documents, bidder and supplier details, submitted bids, evaluation records and award information, where Findhafi is authorised to administer the process.
- Recruitment information, including job applications, CVs, qualifications, work history and employer communications.
- Technical information, such as IP address, device/browser details, log data, cookies and how you use the website.
- Support messages, complaints, feedback and information you choose to provide.

## 2. Why we use information

We use information only for legitimate and explained purposes, including to:

- Create and manage accounts, verify users where appropriate and provide customer support.
- Publish and manage business, product, property, job and tender listings.
- Connect buyers with sellers, prospective tenants with landlords/agents, employers with applicants, and procuring entities with bidders.
- Administer procurement activities under an agreed mandate, including receiving and securely handling bids, arranging opening, supporting evaluation and publishing authorised results.
- Operate, secure, improve and troubleshoot the platform; prevent fraud, abuse and unlawful activity.
- Send service notices and, where permitted, marketing messages. You may opt out of marketing messages.

## 3. Legal grounds for processing

We process personal information where a lawful basis applies under Rwandan law, such as your consent, steps requested by you, performance of a contract, compliance with a legal obligation, or another lawful basis recognised by law. Where consent is used, it must be informed, specific and freely given, and may be withdrawn subject to legal limits.

## 4. When we share information

We may share relevant information:

- With the other party to a transaction or enquiry—for example, a seller, buyer, landlord, agent, employer, applicant, bidder or procuring entity—so the requested service can take place.
- With hosting, communications, security, analytics and other service providers acting under appropriate instructions and safeguards.
- With payment providers or financial institutions only where needed for payment confirmation or related support. Buyers pay sellers directly by MTN MoMo, Airtel Money or bank transfer; Findhafi does not receive or hold those transaction funds.
- With regulators, courts, law-enforcement bodies or other authorities where required or lawfully authorised.
- With a successor or professional adviser where necessary for a lawful business transaction, subject to confidentiality and data-protection requirements.

We do not sell personal information as a data list. Public listings may be visible to website visitors, so do not publish information you do not want made public.

## 5. Procurement and recruitment information

Tender bids, evaluation materials and recruitment applications may contain confidential or sensitive information. Findhafi will limit access to authorised personnel and the relevant procuring entity or employer, apply appropriate safeguards, and disclose information only as required by the applicable process or law. Tender information will be handled under the procuring entity's written instructions and applicable procurement rules. Applicants should send only information relevant to the vacancy.

## 6. Cookies and technical data

We may use essential cookies to operate the website and optional cookies or similar tools for preferences, analytics and performance. You can manage cookies through your browser; blocking essential cookies may affect some features. Where required, we will seek consent before using non-essential cookies.

## 7. Security, storage and international transfers

We use reasonable technical and organisational measures to protect information against unauthorised access, loss, alteration or disclosure. No online system is completely secure. We keep information only for as long as necessary for the stated purpose, legal obligations, dispute resolution, procurement audit requirements and enforcement of agreements. If data is processed or stored outside Rwanda, we will apply the safeguards and conditions required by Rwandan law.

## 8. Your rights

Subject to applicable law and lawful exceptions, you may request access to your personal information, a copy of it, information about its use or recipients, correction of inaccurate information, deletion, restriction or objection where available, and withdrawal of consent where processing relies on consent. You may also complain to Rwanda's Data Protection and Privacy Office. We may need to verify your identity before responding.

## 9. Children

Findhafi is not intended to collect children's personal information without the legally required authorisation. Employers and advertisers must not request or publish unlawful or discriminatory information about applicants.

## 10. Contact and changes

For privacy requests or questions, contact: [Insert Findhafi privacy email] or [Insert postal/business address]. If a Data Protection Officer is required or appointed, their contact details will be published here. We may update this Policy and will publish the revised version with a new effective date.

> Important: Before launch, Findhafi must complete any required registration as a data controller and/or processor with Rwanda's competent supervisory authority, establish appropriate processor agreements and publish valid contact details. This Policy does not replace those compliance steps.

## Legal reference

Law No. 058/2021 of 13 October 2021 relating to the Protection of Personal Data and Privacy (Rwanda), together with applicable regulations and guidance.`;

const defaults: Record<LegalDocumentKey, LegalDocumentDefault> = {
  privacy: {
    document: "privacy",
    title: "Privacy Policy",
    content: privacyContent,
    effectiveDate: "22 November 2026",
    version: "1.0",
  },
  terms: {
    document: "terms",
    title: "Terms and Conditions",
    content: termsContent,
    effectiveDate: "22 November 2026",
    version: "1.0",
  },
};

export function isLegalDocumentKey(value: string): value is LegalDocumentKey {
  return legalDocumentKeys.includes(value as LegalDocumentKey);
}

export function getDefaultLegalDocument(document: LegalDocumentKey): LegalDocument {
  return { ...defaults[document], updatedAt: null };
}

// Pages keep serving the supplied, reviewed copy if the database migration has
// not run yet. Once the legal-document table exists, an administrator's edits
// replace only the relevant document through the protected API.
export async function getLegalDocument(document: LegalDocumentKey): Promise<LegalDocument> {
  const fallback = getDefaultLegalDocument(document);
  try {
    const [stored] = await db
      .select({ content: legalDocuments.content, effectiveDate: legalDocuments.effectiveDate, version: legalDocuments.version, updatedAt: legalDocuments.updatedAt })
      .from(legalDocuments)
      .where(eq(legalDocuments.document, document))
      .limit(1);
    return stored ? { ...fallback, ...stored } : fallback;
  } catch {
    return fallback;
  }
}
