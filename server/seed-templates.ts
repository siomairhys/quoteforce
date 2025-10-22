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
    defaultExecutiveSummary: `<p>Thank you for the opportunity to provide this proposal for your upcoming project. With over [X] years of experience in the construction industry, we have built a reputation for delivering high-quality workmanship, exceptional customer service, and projects completed on time and within budget.</p>

<p>We understand that your project represents a significant investment, and we are committed to ensuring your complete satisfaction. Our team of licensed professionals brings extensive expertise in construction and project management, combined with a dedication to using premium materials and proven techniques.</p>

<p>This proposal outlines our comprehensive approach to your project, including detailed scope of work, timeline, and pricing. We look forward to the opportunity to work with you and deliver results that exceed your expectations.</p>`,
    defaultScopeTemplate: `<p><strong>Project Overview</strong><br>This project encompasses the following key deliverables and work items:</p>

<p><strong>Included Services:</strong></p>
<ul>
<li>Initial site assessment and measurements</li>
<li>Preparation and cleanup of work areas</li>
<li>Professional installation using industry-leading techniques</li>
<li>Quality assurance inspections</li>
<li>Final walkthrough and approval</li>
</ul>

<p><strong>Materials & Standards:</strong><br>All materials will meet or exceed industry standards and local building codes. We use premium-grade products from trusted manufacturers, backed by comprehensive warranties.</p>

<p><strong>Project Management:</strong><br>Your project will be managed by a dedicated project supervisor who will coordinate all activities, ensure quality standards, and maintain open communication throughout the process.</p>`,
    defaultValueProposition: `<p><strong>Why Choose Us:</strong></p>

<p><strong>Experience & Expertise</strong><br>Our team brings decades of combined experience in construction and project management. We stay current with industry best practices and continually invest in training and certifications.</p>

<p><strong>Quality Commitment</strong><br>We take pride in our work and stand behind it with comprehensive warranties. Our quality control processes ensure that every aspect of your project meets the highest standards.</p>

<p><strong>Transparent Communication</strong><br>From the initial consultation through project completion, we maintain clear and consistent communication. You'll always know what's happening, when it's happening, and why.</p>

<p><strong>Licensed & Insured</strong><br>We carry full liability insurance and workers' compensation coverage. All work is performed by licensed professionals in accordance with local building codes.</p>

<p><strong>Customer Satisfaction</strong><br>Our success is built on satisfied customers. We don't consider a project complete until you are completely happy with the results.</p>`,
    defaultLogistics: `<p><strong>Project Coordination:</strong></p>
<ul>
<li>A dedicated project manager will be assigned to your project</li>
<li>Regular progress updates via your preferred communication method</li>
<li>Site visits available by appointment</li>
<li>All work areas will be cleaned daily</li>
<li>Final cleanup and debris removal included</li>
</ul>

<p><strong>Access & Scheduling:</strong></p>
<ul>
<li>Work will be scheduled during agreed-upon hours</li>
<li>Advance notice provided for any schedule changes</li>
<li>Coordination with other trades or contractors as needed</li>
</ul>

<p><strong>Safety & Protection:</strong></p>
<ul>
<li>Full insurance coverage for your protection</li>
<li>Safety protocols followed on all job sites</li>
<li>Protection of existing structures and landscaping</li>
</ul>`,
    defaultTimeline: `<p><strong>Project Timeline:</strong></p>

<p><strong>Phase 1: Planning & Preparation</strong> (Week 1)</p>
<ul>
<li>Final measurements and site assessment</li>
<li>Material procurement and scheduling</li>
<li>Site preparation and protection</li>
</ul>

<p><strong>Phase 2: Execution</strong> (Weeks 2-3)</p>
<ul>
<li>Main project work and installation</li>
<li>Regular quality inspections</li>
<li>Progress updates</li>
</ul>

<p><strong>Phase 3: Completion</strong> (Week 4)</p>
<ul>
<li>Final details and finishing work</li>
<li>Quality assurance review</li>
<li>Client walkthrough and approval</li>
<li>Final cleanup</li>
</ul>

<p><em>Note: Timeline may vary based on project scope, weather conditions, and material availability. We will communicate any adjustments promptly.</em></p>`,
    defaultWarranty: `<p><strong>Our Warranty Commitment:</strong></p>

<p><strong>Workmanship Warranty:</strong><br>We stand behind our work with a [X]-year warranty on all labor and installation. This warranty covers defects in workmanship and ensures that all work meets industry standards.</p>

<p><strong>Materials Warranty:</strong><br>All materials are covered by manufacturer warranties ranging from [X] to [X] years. We will provide all warranty documentation upon project completion.</p>

<p><strong>Service Commitment:</strong><br>Should any warranty issue arise, we will respond promptly to assess and resolve the matter. Our goal is your complete satisfaction both during and after the project.</p>

<p><strong>Warranty Coverage Includes:</strong></p>
<ul>
<li>Defects in workmanship</li>
<li>Installation issues</li>
<li>Material defects (as per manufacturer terms)</li>
<li>Structural integrity of completed work</li>
</ul>

<p><strong>Warranty Service:</strong><br>Contact us immediately if you notice any issues. We will schedule an inspection and complete any necessary warranty work promptly and professionally.</p>`,
    defaultTerms: `<p><strong>Terms & Conditions:</strong></p>

<ol>
<li><strong>Pricing:</strong> This proposal is valid for 30 days from the date of issue. Prices are subject to change after this period.</li>
<li><strong>Payment Schedule:</strong>
   <ul>
   <li>30% deposit upon contract signing</li>
   <li>40% at project midpoint</li>
   <li>30% upon satisfactory completion</li>
   </ul>
</li>
<li><strong>Changes:</strong> Any changes to the scope of work must be documented in writing and may affect the project timeline and cost.</li>
<li><strong>Permits:</strong> All necessary permits will be obtained and costs are included in this proposal unless otherwise noted.</li>
<li><strong>Insurance:</strong> We carry comprehensive liability and workers' compensation insurance.</li>
<li><strong>Schedule:</strong> Work will commence within [X] days of deposit receipt and permit approval.</li>
<li><strong>Cancellation:</strong> Cancellations must be in writing. Deposit may be retained to cover committed costs.</li>
</ol>`,
    isDefault: false,
  },
  {
    name: "Professional Services",
    description: "Ideal for consultants, agencies, and service providers. Focus on deliverables and value proposition.",
    isSystemTemplate: true,
    userId: null,
    companyTagline: "Strategic Solutions for Business Growth",
    defaultProposalTitle: "Service Proposal",
    defaultExecutiveSummary: `<p>Thank you for considering our services for your upcoming project. We are excited about the opportunity to partner with you and help achieve your business objectives.</p>

<p>Our team specializes in delivering strategic solutions that drive measurable results. We combine industry expertise, proven methodologies, and innovative thinking to create customized approaches that align with your unique needs and goals.</p>

<p>This proposal outlines our understanding of your requirements, our recommended approach, expected deliverables, and investment details. We are committed to delivering exceptional value and building a long-term partnership based on trust, transparency, and results.</p>

<p>We look forward to discussing this proposal with you and answering any questions you may have.</p>`,
    defaultScopeTemplate: `<p><strong>Service Overview</strong><br>This engagement encompasses the following key deliverables and service components:</p>

<p><strong>Core Services:</strong></p>
<ul>
<li>Comprehensive discovery and needs assessment</li>
<li>Strategic planning and recommendations</li>
<li>Implementation and execution support</li>
<li>Performance monitoring and optimization</li>
<li>Regular reporting and communication</li>
</ul>

<p><strong>Deliverables:</strong><br>All project deliverables will be delivered according to the agreed timeline and will include:</p>
<ul>
<li>Detailed documentation and reports</li>
<li>Implementation guides and resources</li>
<li>Training and knowledge transfer</li>
<li>Ongoing support during transition</li>
</ul>

<p><strong>Project Approach:</strong><br>We follow a structured methodology that ensures quality, efficiency, and alignment with your objectives. Our collaborative approach keeps you involved and informed throughout the engagement.</p>`,
    defaultValueProposition: `<p><strong>Why Partner With Us:</strong></p>

<p><strong>Proven Expertise</strong><br>Our team brings deep industry knowledge and a track record of successful engagements. We stay ahead of market trends and best practices to deliver cutting-edge solutions.</p>

<p><strong>Customized Solutions</strong><br>We don't believe in one-size-fits-all approaches. Every engagement is tailored to your specific needs, challenges, and opportunities.</p>

<p><strong>Results-Driven</strong><br>We focus on delivering measurable outcomes that impact your bottom line. Success is defined by your results, not just our activities.</p>

<p><strong>Collaborative Partnership</strong><br>We work as an extension of your team, fostering open communication and collaboration. Your success is our success.</p>

<p><strong>Continuous Improvement</strong><br>We don't just deliver and disappear. We provide ongoing support and optimization to ensure sustained success and maximum ROI.</p>`,
    defaultLogistics: `<p><strong>Engagement Structure:</strong></p>
<ul>
<li>Dedicated account manager for seamless coordination</li>
<li>Regular check-in meetings (weekly or bi-weekly)</li>
<li>Shared project management platform for transparency</li>
<li>Flexible communication via email, phone, or video conference</li>
</ul>

<p><strong>Resource Allocation:</strong></p>
<ul>
<li>Senior consultant oversight on all deliverables</li>
<li>Specialized expertise applied as needed</li>
<li>Quality review process for all work products</li>
</ul>

<p><strong>Tools & Systems:</strong></p>
<ul>
<li>Project management and collaboration tools provided</li>
<li>Secure file sharing and document management</li>
<li>Progress tracking and reporting dashboards</li>
</ul>`,
    defaultTimeline: `<p><strong>Project Timeline:</strong></p>

<p><strong>Phase 1: Discovery & Planning</strong> (Weeks 1-2)</p>
<ul>
<li>Stakeholder interviews and requirements gathering</li>
<li>Current state assessment</li>
<li>Strategy development and planning</li>
</ul>

<p><strong>Phase 2: Development & Implementation</strong> (Weeks 3-6)</p>
<ul>
<li>Solution development and creation</li>
<li>Iterative review and refinement</li>
<li>Testing and validation</li>
</ul>

<p><strong>Phase 3: Delivery & Support</strong> (Weeks 7-8)</p>
<ul>
<li>Final deliverable completion</li>
<li>Training and knowledge transfer</li>
<li>Transition to ongoing support</li>
</ul>

<p><strong>Ongoing: Optimization & Support</strong></p>
<ul>
<li>Performance monitoring</li>
<li>Continuous improvement recommendations</li>
<li>Regular reporting and reviews</li>
</ul>

<p><em>Timeline reflects typical engagement structure and may be adjusted based on project complexity and requirements.</em></p>`,
    defaultWarranty: `<p><strong>Our Service Commitment:</strong></p>

<p><strong>Quality Guarantee:</strong><br>We are committed to delivering work that meets the highest professional standards. All deliverables will be reviewed for quality and accuracy before submission.</p>

<p><strong>Satisfaction Commitment:</strong><br>Your satisfaction is our priority. We will work with you to address any concerns and ensure deliverables meet your expectations.</p>

<p><strong>Revision Policy:</strong><br>We include [X] rounds of revisions in our standard engagement to ensure final deliverables align with your vision and requirements.</p>

<p><strong>Support Period:</strong><br>Following project completion, we provide [X] days of support for questions or clarifications related to the deliverables.</p>

<p><strong>Long-term Partnership:</strong><br>We view each engagement as the beginning of a long-term partnership. We're here to support your ongoing success and growth.</p>`,
    defaultTerms: `<p><strong>Terms & Conditions:</strong></p>

<ol>
<li><strong>Proposal Validity:</strong> This proposal is valid for 30 days from the date of issue.</li>
<li><strong>Investment & Payment:</strong>
   <ul>
   <li>50% upon contract signing and project initiation</li>
   <li>25% at project midpoint</li>
   <li>25% upon satisfactory completion</li>
   </ul>
</li>
<li><strong>Scope Changes:</strong> Any modifications to the scope of work will be documented via change order and may affect timeline and investment.</li>
<li><strong>Confidentiality:</strong> All information shared during this engagement will be treated as confidential.</li>
<li><strong>Intellectual Property:</strong> Ownership and usage rights of deliverables will be detailed in the final contract.</li>
<li><strong>Timeline:</strong> Project will commence within [X] business days of contract signing and deposit receipt.</li>
<li><strong>Cancellation:</strong> Either party may terminate with 30 days written notice. Fees for completed work and committed costs will apply.</li>
</ol>`,
    isDefault: false,
  },
  {
    name: "General Business",
    description: "Versatile template suitable for various business proposals. Easily customizable for different industries and project types.",
    isSystemTemplate: true,
    userId: null,
    companyTagline: "Your Trusted Business Partner",
    defaultProposalTitle: "Business Proposal",
    defaultExecutiveSummary: `<p>Thank you for the opportunity to submit this proposal. We appreciate your consideration and are excited about the possibility of working together.</p>

<p>Our company is dedicated to delivering high-quality solutions that meet and exceed client expectations. We bring professionalism, expertise, and a commitment to excellence to every engagement.</p>

<p>This proposal outlines our understanding of your needs, our proposed solution, and the investment required. We have structured this proposal to provide clear information and transparent pricing, making it easy for you to make an informed decision.</p>

<p>We are confident that our solution will deliver significant value to your organization, and we look forward to the opportunity to demonstrate our capabilities.</p>`,
    defaultScopeTemplate: `<p><strong>Project Overview</strong><br>This project includes the following components and deliverables:</p>

<p><strong>Scope of Work:</strong></p>
<ul>
<li>Comprehensive needs assessment and planning</li>
<li>Solution design and development</li>
<li>Implementation and deployment</li>
<li>Testing and quality assurance</li>
<li>Documentation and training</li>
</ul>

<p><strong>Included Services:</strong><br>All services necessary to successfully complete this project are included in our proposal. This encompasses planning, execution, and support to ensure a smooth and successful outcome.</p>

<p><strong>Project Deliverables:</strong><br>Upon completion, you will receive all agreed-upon deliverables, fully documented and ready for use. We ensure all deliverables meet professional standards and your specific requirements.</p>`,
    defaultValueProposition: `<p><strong>Why Choose Our Solution:</strong></p>

<p><strong>Professional Excellence</strong><br>We bring experienced professionals and proven processes to every project. Our team is committed to delivering quality results that meet your standards.</p>

<p><strong>Customer Focus</strong><br>Your satisfaction is our top priority. We listen to your needs, communicate clearly, and work collaboratively to achieve your goals.</p>

<p><strong>Reliable Delivery</strong><br>We understand the importance of meeting commitments. Our project management approach ensures timely delivery without compromising quality.</p>

<p><strong>Competitive Value</strong><br>We offer competitive pricing while maintaining high standards of quality and service. Our transparent pricing means no hidden costs or surprises.</p>

<p><strong>Ongoing Support</strong><br>Our relationship doesn't end with project completion. We provide support and are available to assist with future needs.</p>`,
    defaultLogistics: `<p><strong>Project Management:</strong></p>
<ul>
<li>Assigned project coordinator for all communication</li>
<li>Regular progress updates</li>
<li>Scheduled meetings and reviews</li>
<li>Clear escalation procedures for issues or concerns</li>
</ul>

<p><strong>Communication:</strong></p>
<ul>
<li>Primary contact point established</li>
<li>Email and phone support during business hours</li>
<li>Response within [X] business hours</li>
<li>Regular status reports</li>
</ul>

<p><strong>Coordination:</strong></p>
<ul>
<li>Flexible scheduling to minimize disruption</li>
<li>Coordination with your team and other stakeholders</li>
<li>Professional conduct and respect for your work environment</li>
</ul>`,
    defaultTimeline: `<p><strong>Project Schedule:</strong></p>

<p><strong>Phase 1: Initiation</strong> (Week 1)</p>
<ul>
<li>Project kickoff meeting</li>
<li>Requirements confirmation</li>
<li>Resource allocation and planning</li>
</ul>

<p><strong>Phase 2: Execution</strong> (Weeks 2-4)</p>
<ul>
<li>Primary work and development</li>
<li>Regular progress check-ins</li>
<li>Issue resolution and adjustments</li>
</ul>

<p><strong>Phase 3: Completion</strong> (Week 5)</p>
<ul>
<li>Final deliverables and documentation</li>
<li>Review and acceptance</li>
<li>Knowledge transfer and training</li>
</ul>

<p><strong>Post-Project:</strong></p>
<ul>
<li>Follow-up support</li>
<li>Feedback and evaluation</li>
<li>Discussion of future opportunities</li>
</ul>

<p><em>Actual timeline may vary based on project complexity and scope. We will keep you informed of any adjustments.</em></p>`,
    defaultWarranty: `<p><strong>Service Guarantee:</strong></p>

<p><strong>Quality Commitment:</strong><br>We stand behind the quality of our work. All deliverables will meet professional standards and the specifications outlined in this proposal.</p>

<p><strong>Satisfaction:</strong><br>We are committed to your satisfaction. If any aspect of our work does not meet your expectations, we will work to address your concerns promptly.</p>

<p><strong>Support Period:</strong><br>Following project completion, we provide [X] days of complimentary support for questions or issues related to the deliverables.</p>

<p><strong>Corrections:</strong><br>Any errors or defects in our work will be corrected at no additional charge during the support period.</p>

<p><strong>Long-term Relationship:</strong><br>We value long-term client relationships and are available for future projects and ongoing support.</p>`,
    defaultTerms: `<p><strong>Terms & Conditions:</strong></p>

<ol>
<li><strong>Proposal Validity:</strong> This proposal remains valid for 30 days from the issue date.</li>
<li><strong>Payment Terms:</strong>
   <ul>
   <li>40% deposit upon contract signing</li>
   <li>30% at project midpoint</li>
   <li>30% upon final delivery and acceptance</li>
   </ul>
</li>
<li><strong>Scope Modifications:</strong> Changes to the project scope must be documented in writing and may affect the timeline and cost.</li>
<li><strong>Confidentiality:</strong> All client information will be kept confidential and used solely for the purposes of this engagement.</li>
<li><strong>Start Date:</strong> Work will begin within [X] days of receiving the deposit and signed contract.</li>
<li><strong>Acceptance:</strong> Final deliverables must be accepted or feedback provided within [X] days of delivery.</li>
<li><strong>Cancellation:</strong> Either party may cancel with written notice. Payment will be due for work completed to date.</li>
</ol>`,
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
