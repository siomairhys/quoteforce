import { db } from "./db";
import { proposalTemplates } from "@shared/schema";
import { eq } from "drizzle-orm";

const starterTemplates = [
  {
    name: "Construction & Roofing",
    description: "Professional template for construction and roofing contractors. Includes warranty terms and project timeline sections.",
    isSystemTemplate: true,
    userId: null,
    companyTagline: "Building Excellence, One Project at a Time",
    defaultProposalTitle: "Project Proposal",
    defaultExecutiveSummary: `Thank you for the opportunity to provide this proposal for your upcoming project. With over [X] years of experience in the construction industry, we have built a reputation for delivering high-quality workmanship, exceptional customer service, and projects completed on time and within budget.

We understand that your project represents a significant investment, and we are committed to ensuring your complete satisfaction. Our team of licensed professionals brings extensive expertise in construction and project management, combined with a dedication to using premium materials and proven techniques.

This proposal outlines our comprehensive approach to your project, including detailed scope of work, timeline, and pricing. We look forward to the opportunity to work with you and deliver results that exceed your expectations.`,
    defaultScopeTemplate: `**Project Overview**
This project encompasses the following key deliverables and work items:

**Included Services:**
- Initial site assessment and measurements
- Preparation and cleanup of work areas
- Professional installation using industry-leading techniques
- Quality assurance inspections
- Final walkthrough and approval

**Materials & Standards:**
All materials will meet or exceed industry standards and local building codes. We use premium-grade products from trusted manufacturers, backed by comprehensive warranties.

**Project Management:**
Your project will be managed by a dedicated project supervisor who will coordinate all activities, ensure quality standards, and maintain open communication throughout the process.`,
    defaultValueProposition: `**Why Choose Us:**

**Experience & Expertise**
Our team brings decades of combined experience in construction and project management. We stay current with industry best practices and continually invest in training and certifications.

**Quality Commitment**
We take pride in our work and stand behind it with comprehensive warranties. Our quality control processes ensure that every aspect of your project meets the highest standards.

**Transparent Communication**
From the initial consultation through project completion, we maintain clear and consistent communication. You'll always know what's happening, when it's happening, and why.

**Licensed & Insured**
We carry full liability insurance and workers' compensation coverage. All work is performed by licensed professionals in accordance with local building codes.

**Customer Satisfaction**
Our success is built on satisfied customers. We don't consider a project complete until you are completely happy with the results.`,
    defaultLogistics: `**Project Coordination:**
- A dedicated project manager will be assigned to your project
- Regular progress updates via your preferred communication method
- Site visits available by appointment
- All work areas will be cleaned daily
- Final cleanup and debris removal included

**Access & Scheduling:**
- Work will be scheduled during agreed-upon hours
- Advance notice provided for any schedule changes
- Coordination with other trades or contractors as needed

**Safety & Protection:**
- Full insurance coverage for your protection
- Safety protocols followed on all job sites
- Protection of existing structures and landscaping`,
    defaultTimeline: `**Project Timeline:**

**Phase 1: Planning & Preparation** (Week 1)
- Final measurements and site assessment
- Material procurement and scheduling
- Site preparation and protection

**Phase 2: Execution** (Weeks 2-3)
- Main project work and installation
- Regular quality inspections
- Progress updates

**Phase 3: Completion** (Week 4)
- Final details and finishing work
- Quality assurance review
- Client walkthrough and approval
- Final cleanup

*Note: Timeline may vary based on project scope, weather conditions, and material availability. We will communicate any adjustments promptly.*`,
    defaultWarranty: `**Our Warranty Commitment:**

**Workmanship Warranty:**
We stand behind our work with a [X]-year warranty on all labor and installation. This warranty covers defects in workmanship and ensures that all work meets industry standards.

**Materials Warranty:**
All materials are covered by manufacturer warranties ranging from [X] to [X] years. We will provide all warranty documentation upon project completion.

**Service Commitment:**
Should any warranty issue arise, we will respond promptly to assess and resolve the matter. Our goal is your complete satisfaction both during and after the project.

**Warranty Coverage Includes:**
- Defects in workmanship
- Installation issues
- Material defects (as per manufacturer terms)
- Structural integrity of completed work

**Warranty Service:**
Contact us immediately if you notice any issues. We will schedule an inspection and complete any necessary warranty work promptly and professionally.`,
    defaultTerms: `**Terms & Conditions:**

1. **Pricing:** This proposal is valid for 30 days from the date of issue. Prices are subject to change after this period.

2. **Payment Schedule:**
   - 30% deposit upon contract signing
   - 40% at project midpoint
   - 30% upon satisfactory completion

3. **Changes:** Any changes to the scope of work must be documented in writing and may affect the project timeline and cost.

4. **Permits:** All necessary permits will be obtained and costs are included in this proposal unless otherwise noted.

5. **Insurance:** We carry comprehensive liability and workers' compensation insurance.

6. **Schedule:** Work will commence within [X] days of deposit receipt and permit approval.

7. **Cancellation:** Cancellations must be in writing. Deposit may be retained to cover committed costs.`,
    isDefault: false,
  },
  {
    name: "Professional Services",
    description: "Ideal for consultants, agencies, and service providers. Focus on deliverables and value proposition.",
    isSystemTemplate: true,
    userId: null,
    companyTagline: "Strategic Solutions for Business Growth",
    defaultProposalTitle: "Service Proposal",
    defaultExecutiveSummary: `Thank you for considering our services for your upcoming project. We are excited about the opportunity to partner with you and help achieve your business objectives.

Our team specializes in delivering strategic solutions that drive measurable results. We combine industry expertise, proven methodologies, and innovative thinking to create customized approaches that align with your unique needs and goals.

This proposal outlines our understanding of your requirements, our recommended approach, expected deliverables, and investment details. We are committed to delivering exceptional value and building a long-term partnership based on trust, transparency, and results.

We look forward to discussing this proposal with you and answering any questions you may have.`,
    defaultScopeTemplate: `**Service Overview**
This engagement encompasses the following key deliverables and service components:

**Core Services:**
- Comprehensive discovery and needs assessment
- Strategic planning and recommendations
- Implementation and execution support
- Performance monitoring and optimization
- Regular reporting and communication

**Deliverables:**
All project deliverables will be delivered according to the agreed timeline and will include:
- Detailed documentation and reports
- Implementation guides and resources
- Training and knowledge transfer
- Ongoing support during transition

**Project Approach:**
We follow a structured methodology that ensures quality, efficiency, and alignment with your objectives. Our collaborative approach keeps you involved and informed throughout the engagement.`,
    defaultValueProposition: `**Why Partner With Us:**

**Proven Expertise**
Our team brings deep industry knowledge and a track record of successful engagements. We stay ahead of market trends and best practices to deliver cutting-edge solutions.

**Customized Solutions**
We don't believe in one-size-fits-all approaches. Every engagement is tailored to your specific needs, challenges, and opportunities.

**Results-Driven**
We focus on delivering measurable outcomes that impact your bottom line. Success is defined by your results, not just our activities.

**Collaborative Partnership**
We work as an extension of your team, fostering open communication and collaboration. Your success is our success.

**Continuous Improvement**
We don't just deliver and disappear. We provide ongoing support and optimization to ensure sustained success and maximum ROI.`,
    defaultLogistics: `**Engagement Structure:**
- Dedicated account manager for seamless coordination
- Regular check-in meetings (weekly or bi-weekly)
- Shared project management platform for transparency
- Flexible communication via email, phone, or video conference

**Resource Allocation:**
- Senior consultant oversight on all deliverables
- Specialized expertise applied as needed
- Quality review process for all work products

**Tools & Systems:**
- Project management and collaboration tools provided
- Secure file sharing and document management
- Progress tracking and reporting dashboards`,
    defaultTimeline: `**Project Timeline:**

**Phase 1: Discovery & Planning** (Weeks 1-2)
- Stakeholder interviews and requirements gathering
- Current state assessment
- Strategy development and planning

**Phase 2: Development & Implementation** (Weeks 3-6)
- Solution development and creation
- Iterative review and refinement
- Testing and validation

**Phase 3: Delivery & Support** (Weeks 7-8)
- Final deliverable completion
- Training and knowledge transfer
- Transition to ongoing support

**Ongoing: Optimization & Support**
- Performance monitoring
- Continuous improvement recommendations
- Regular reporting and reviews

*Timeline reflects typical engagement structure and may be adjusted based on project complexity and requirements.*`,
    defaultWarranty: `**Our Service Commitment:**

**Quality Guarantee:**
We are committed to delivering work that meets the highest professional standards. All deliverables will be reviewed for quality and accuracy before submission.

**Satisfaction Commitment:**
Your satisfaction is our priority. We will work with you to address any concerns and ensure deliverables meet your expectations.

**Revision Policy:**
We include [X] rounds of revisions in our standard engagement to ensure final deliverables align with your vision and requirements.

**Support Period:**
Following project completion, we provide [X] days of support for questions or clarifications related to the deliverables.

**Long-term Partnership:**
We view each engagement as the beginning of a long-term partnership. We're here to support your ongoing success and growth.`,
    defaultTerms: `**Terms & Conditions:**

1. **Proposal Validity:** This proposal is valid for 30 days from the date of issue.

2. **Investment & Payment:**
   - 50% upon contract signing and project initiation
   - 25% at project midpoint
   - 25% upon satisfactory completion

3. **Scope Changes:** Any modifications to the scope of work will be documented via change order and may affect timeline and investment.

4. **Confidentiality:** All information shared during this engagement will be treated as confidential.

5. **Intellectual Property:** Ownership and usage rights of deliverables will be detailed in the final contract.

6. **Timeline:** Project will commence within [X] business days of contract signing and deposit receipt.

7. **Cancellation:** Either party may terminate with 30 days written notice. Fees for completed work and committed costs will apply.`,
    isDefault: false,
  },
  {
    name: "General Business",
    description: "Versatile template suitable for various business proposals. Easily customizable for different industries and project types.",
    isSystemTemplate: true,
    userId: null,
    companyTagline: "Your Trusted Business Partner",
    defaultProposalTitle: "Business Proposal",
    defaultExecutiveSummary: `Thank you for the opportunity to submit this proposal. We appreciate your consideration and are excited about the possibility of working together.

Our company is dedicated to delivering high-quality solutions that meet and exceed client expectations. We bring professionalism, expertise, and a commitment to excellence to every engagement.

This proposal outlines our understanding of your needs, our proposed solution, and the investment required. We have structured this proposal to provide clear information and transparent pricing, making it easy for you to make an informed decision.

We are confident that our solution will deliver significant value to your organization, and we look forward to the opportunity to demonstrate our capabilities.`,
    defaultScopeTemplate: `**Project Overview**
This project includes the following components and deliverables:

**Scope of Work:**
- Comprehensive needs assessment and planning
- Solution design and development
- Implementation and deployment
- Testing and quality assurance
- Documentation and training

**Included Services:**
All services necessary to successfully complete this project are included in our proposal. This encompasses planning, execution, and support to ensure a smooth and successful outcome.

**Project Deliverables:**
Upon completion, you will receive all agreed-upon deliverables, fully documented and ready for use. We ensure all deliverables meet professional standards and your specific requirements.`,
    defaultValueProposition: `**Why Choose Our Solution:**

**Professional Excellence**
We bring experienced professionals and proven processes to every project. Our team is committed to delivering quality results that meet your standards.

**Customer Focus**
Your satisfaction is our top priority. We listen to your needs, communicate clearly, and work collaboratively to achieve your goals.

**Reliable Delivery**
We understand the importance of meeting commitments. Our project management approach ensures timely delivery without compromising quality.

**Competitive Value**
We offer competitive pricing while maintaining high standards of quality and service. Our transparent pricing means no hidden costs or surprises.

**Ongoing Support**
Our relationship doesn't end with project completion. We provide support and are available to assist with future needs.`,
    defaultLogistics: `**Project Management:**
- Assigned project coordinator for all communication
- Regular progress updates
- Scheduled meetings and reviews
- Clear escalation procedures for issues or concerns

**Communication:**
- Primary contact point established
- Email and phone support during business hours
- Response within [X] business hours
- Regular status reports

**Coordination:**
- Flexible scheduling to minimize disruption
- Coordination with your team and other stakeholders
- Professional conduct and respect for your work environment`,
    defaultTimeline: `**Project Schedule:**

**Phase 1: Initiation** (Week 1)
- Project kickoff meeting
- Requirements confirmation
- Resource allocation and planning

**Phase 2: Execution** (Weeks 2-4)
- Primary work and development
- Regular progress check-ins
- Issue resolution and adjustments

**Phase 3: Completion** (Week 5)
- Final deliverables and documentation
- Review and acceptance
- Knowledge transfer and training

**Post-Project:**
- Follow-up support
- Feedback and evaluation
- Discussion of future opportunities

*Actual timeline may vary based on project complexity and scope. We will keep you informed of any adjustments.*`,
    defaultWarranty: `**Service Guarantee:**

**Quality Commitment:**
We stand behind the quality of our work. All deliverables will meet professional standards and the specifications outlined in this proposal.

**Satisfaction:**
We are committed to your satisfaction. If any aspect of our work does not meet your expectations, we will work to address your concerns promptly.

**Support Period:**
Following project completion, we provide [X] days of complimentary support for questions or issues related to the deliverables.

**Corrections:**
Any errors or defects in our work will be corrected at no additional charge during the support period.

**Long-term Relationship:**
We value long-term client relationships and are available for future projects and ongoing support.`,
    defaultTerms: `**Terms & Conditions:**

1. **Proposal Validity:** This proposal remains valid for 30 days from the issue date.

2. **Payment Terms:**
   - 40% deposit upon contract signing
   - 30% at project midpoint
   - 30% upon final delivery and acceptance

3. **Scope Modifications:** Changes to the project scope must be documented in writing and may affect the timeline and cost.

4. **Confidentiality:** All client information will be kept confidential and used solely for the purposes of this engagement.

5. **Start Date:** Work will begin within [X] days of receiving the deposit and signed contract.

6. **Acceptance:** Final deliverables must be accepted or feedback provided within [X] days of delivery.

7. **Cancellation:** Either party may cancel with written notice. Payment will be due for work completed to date.`,
    isDefault: false,
  },
];

async function seedTemplates() {
  console.log("Starting template seeding...");
  
  try {
    // Check if system templates already exist
    const existingTemplates = await db
      .select()
      .from(proposalTemplates)
      .where(eq(proposalTemplates.isSystemTemplate, true));

    if (existingTemplates.length > 0) {
      console.log(`Found ${existingTemplates.length} existing system templates. Skipping seed.`);
      console.log("To reseed, delete existing system templates first.");
      return;
    }

    // Insert starter templates
    for (const template of starterTemplates) {
      await db.insert(proposalTemplates).values(template);
      console.log(`✓ Created template: ${template.name}`);
    }

    console.log("\n✅ Template seeding completed successfully!");
    console.log(`Inserted ${starterTemplates.length} system templates.`);
  } catch (error) {
    console.error("❌ Error seeding templates:", error);
    throw error;
  }
}

// Run the seed function
seedTemplates()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
