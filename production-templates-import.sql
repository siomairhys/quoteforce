-- Production Database Import Script for Proposal Templates
-- Run this script in your production database to import the proposal templates

-- Template 1: Construction & Roofing (System Template)
INSERT INTO proposal_templates (
  id, user_id, name, company_tagline, default_proposal_title, 
  default_executive_summary, default_scope_template, default_value_proposition,
  default_logistics, default_timeline, default_warranty, default_terms,
  created_at, updated_at, description, is_system_template, is_default
) VALUES (
  '58fe3d44-39d1-4561-b959-515afe2fd194',
  NULL,
  'Construction & Roofing',
  'Building Excellence, One Project at a Time',
  'Project Proposal',
  '<p>Thank you for the opportunity to provide this proposal for your upcoming project. With over [X] years of experience in the construction industry, we have built a reputation for delivering high-quality workmanship, exceptional customer service, and projects completed on time and within budget.</p>

<p>We understand that your project represents a significant investment, and we are committed to ensuring your complete satisfaction. Our team of licensed professionals brings extensive expertise in construction and project management, combined with a dedication to using premium materials and proven techniques.</p>

<p>This proposal outlines our comprehensive approach to your project, including detailed scope of work, timeline, and pricing. We look forward to the opportunity to work with you and deliver results that exceed your expectations.</p>',
  '<p><strong>Project Overview</strong><br>This project encompasses the following key deliverables and work items:</p>

<p><strong>Included Services:</strong></p>
<ul>
<li>Initial site assessment and measurements</li>
<li>Preparation and cleanup of work areas</li>
<li>Professional installation using industry-leading techniques</li>
<li>Quality assurance inspections</li>
<li>Final walkthrough and approval</li>
</ul>

<p><strong>Materials & Standards:</strong><br>All materials will meet or exceed industry standards and local building codes. We use premium-grade products from trusted manufacturers, backed by comprehensive warranties.</p>

<p><strong>Project Management:</strong><br>Your project will be managed by a dedicated project supervisor who will coordinate all activities, ensure quality standards, and maintain open communication throughout the process.</p>',
  '<p><strong>Why Choose Us:</strong></p>

<p><strong>Experience & Expertise</strong><br>Our team brings decades of combined experience in construction and project management. We stay current with industry best practices and continually invest in training and certifications.</p>

<p><strong>Quality Commitment</strong><br>We take pride in our work and stand behind it with comprehensive warranties. Our quality control processes ensure that every aspect of your project meets the highest standards.</p>

<p><strong>Transparent Communication</strong><br>From the initial consultation through project completion, we maintain clear and consistent communication. You''ll always know what''s happening, when it''s happening, and why.</p>

<p><strong>Licensed & Insured</strong><br>We carry full liability insurance and workers'' compensation coverage. All work is performed by licensed professionals in accordance with local building codes.</p>

<p><strong>Customer Satisfaction</strong><br>Our success is built on satisfied customers. We don''t consider a project complete until you are completely happy with the results.</p>',
  '<p><strong>Project Coordination:</strong></p>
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
</ul>',
  '<p><strong>Project Timeline:</strong></p>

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

<p><em>Note: Timeline may vary based on project scope, weather conditions, and material availability. We will communicate any adjustments promptly.</em></p>',
  '<p><strong>Our Warranty Commitment:</strong></p>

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

<p><strong>Warranty Service:</strong><br>Contact us immediately if you notice any issues. We will schedule an inspection and complete any necessary warranty work promptly and professionally.</p>',
  '<p><strong>Terms & Conditions:</strong></p>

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
<li><strong>Insurance:</strong> We carry comprehensive liability and workers'' compensation insurance.</li>
<li><strong>Schedule:</strong> Work will commence within [X] days of deposit receipt and permit approval.</li>
<li><strong>Cancellation:</strong> Cancellations must be in writing. Deposit may be retained to cover committed costs.</li>
</ol>',
  NOW(),
  NOW(),
  'Professional template for construction and roofing contractors. Includes warranty terms and project timeline sections.',
  true,
  false
)
ON CONFLICT (id) DO NOTHING;

-- Template 2: Professional Services
INSERT INTO proposal_templates (
  id, user_id, name, company_tagline, default_proposal_title, 
  default_executive_summary, default_scope_template, default_value_proposition,
  default_logistics, default_timeline, default_warranty, default_terms,
  created_at, updated_at, description, is_system_template, is_default
) VALUES (
  '5ad834b6-5e6a-45cf-9884-e1d1fc10238e',
  NULL,
  'Professional Services',
  'Strategic Solutions for Business Growth',
  'Service Proposal',
  '<p>Thank you for considering our services for your upcoming project. We are excited about the opportunity to partner with you and help achieve your business objectives.</p>

<p>Our team specializes in delivering strategic solutions that drive measurable results. We combine industry expertise, proven methodologies, and innovative thinking to create customized approaches that align with your unique needs and goals.</p>

<p>This proposal outlines our understanding of your requirements, our recommended approach, expected deliverables, and investment details. We are committed to delivering exceptional value and building a long-term partnership based on trust, transparency, and results.</p>

<p>We look forward to discussing this proposal with you and answering any questions you may have.</p>',
  '<p><strong>Service Overview</strong><br>This engagement encompasses the following key deliverables and service components:</p>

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

<p><strong>Project Approach:</strong><br>We follow a structured methodology that ensures quality, efficiency, and alignment with your objectives. Our collaborative approach keeps you involved and informed throughout the engagement.</p>',
  '<p><strong>Why Partner With Us:</strong></p>

<p><strong>Proven Expertise</strong><br>Our team brings deep industry knowledge and a track record of successful engagements. We stay ahead of market trends and best practices to deliver cutting-edge solutions.</p>

<p><strong>Customized Solutions</strong><br>We don''t believe in one-size-fits-all approaches. Every engagement is tailored to your specific needs, challenges, and opportunities.</p>

<p><strong>Results-Driven</strong><br>We focus on delivering measurable outcomes that impact your bottom line. Success is defined by your results, not just our activities.</p>

<p><strong>Collaborative Partnership</strong><br>We work as an extension of your team, fostering open communication and collaboration. Your success is our success.</p>

<p><strong>Continuous Improvement</strong><br>We don''t just deliver and disappear. We provide ongoing support and optimization to ensure sustained success and maximum ROI.</p>',
  '<p><strong>Engagement Structure:</strong></p>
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
</ul>',
  '<p><strong>Project Timeline:</strong></p>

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

<p><em>Timeline reflects typical engagement structure and may be adjusted based on project complexity and requirements.</em></p>',
  '<p><strong>Our Service Commitment:</strong></p>

<p><strong>Quality Guarantee:</strong><br>We are committed to delivering work that meets the highest professional standards. All deliverables will be reviewed for quality and accuracy before submission.</p>

<p><strong>Satisfaction Commitment:</strong><br>Your satisfaction is our priority. We will work with you to address any concerns and ensure deliverables meet your expectations.</p>

<p><strong>Revision Policy:</strong><br>We include [X] rounds of revisions in our standard engagement to ensure final deliverables align with your vision and requirements.</p>

<p><strong>Support Period:</strong><br>Following project completion, we provide [X] days of support for questions or clarifications related to the deliverables.</p>

<p><strong>Long-term Partnership:</strong><br>We view each engagement as the beginning of a long-term partnership. We''re here to support your ongoing success and growth.</p>',
  '<p><strong>Terms & Conditions:</strong></p>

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
</ol>',
  NOW(),
  NOW(),
  'Ideal for consultants, agencies, and service providers. Focus on deliverables and value proposition.',
  true,
  false
)
ON CONFLICT (id) DO NOTHING;
