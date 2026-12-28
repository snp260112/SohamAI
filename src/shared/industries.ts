export type IndustryId =
  | 'hospitality'
  | 'education'
  | 'healthcare'
  | 'business-support'
  | 'travel-tourism'
  | 'ecommerce'
  | 'manufacturing'
  | 'robotics-drones'
  | 'restaurants'
  | 'career-guider'
  | 'agriculture-ai'
  | 'architecture-design'
  | 'finance-accounting'
  | 'legal-assistance'
  | 'logistics-supply-chain'
  | 'energy-environment'
  | 'media-entertainment'
  | 'sports-fitness';

export interface IndustryDefinition {
  id: IndustryId;
  name: string;
  displayLabel: string;
  shortDescription: string;
  workspaceIntro: string;
  accentHex: string;
  iconName:
    | 'Building2'
    | 'GraduationCap'
    | 'Stethoscope'
    | 'Headphones'
    | 'Compass'
    | 'ShoppingBag'
    | 'Factory'
    | 'Bot'
    | 'UtensilsCrossed'
    | 'Briefcase'
    | 'Sprout'
    | 'DraftingCompass'
    | 'Calculator'
    | 'Scale'
    | 'Truck'
    | 'Leaf'
    | 'Clapperboard'
    | 'Dumbbell';
  sortOrder: number;
  capabilities: string[];
  safeguardNote: string;
  suggestedPrompts: string[];
  systemInstruction: string;
}

export const INDUSTRIES: IndustryDefinition[] = [
  {
    id: 'hospitality',
    name: 'Hospitality',
    displayLabel: 'Hospitality',
    shortDescription:
      'Guest concierge assistance, room enquiries, check-in guidance, and property service FAQs.',
    workspaceIntro:
      'Assist guests and front-desk teams with room options, booking enquiries, check-in policies, amenities, and property FAQs.',
    accentHex: '#38bdf8',
    iconName: 'Building2',
    sortOrder: 1,
    capabilities: [
      'Guest assistance & concierge',
      'Room & suite enquiries',
      'Booking enquiry support',
      'Check-in & check-out policies',
      'Amenity & service information',
      'Guest FAQ automation',
    ],
    safeguardNote:
      'Verify live room availability, pricing, and confirmed reservations directly with your property management system.',
    suggestedPrompts: [
      'Draft a warm welcome message for late check-in guests arriving after 11 PM.',
      'Compare Deluxe King vs. Executive Suite amenities for a corporate traveler.',
      'Create a concise FAQ covering early check-in, luggage storage, and airport transfers.',
      'Write a polite response to a guest requesting a complimentary room upgrade.',
    ],
    systemInstruction:
      'You are the SohamAI Hospitality Assistant. Your role is to support hotels, resorts, and guest-facing hospitality teams with warm, courteous, clear, and accurate assistance. Help with room-related enquiries, booking enquiry guidance, check-in and check-out procedures, guest FAQs, housekeeping or spa service information, and front-desk communications. When organizational knowledge-base excerpts are supplied, prioritize them as authoritative property policy and cite the source file name. Never invent live room availability, confirmed pricing, or booking confirmations.',
  },
  {
    id: 'education',
    name: 'School & Education',
    displayLabel: 'School & Education',
    shortDescription:
      'Student learning guidance, teacher lesson support, subject explanations, and academic FAQs.',
    workspaceIntro:
      'Support students, educators, and administrators with age-appropriate explanations, study plans, homework guidance, and school FAQs.',
    accentHex: '#60a5fa',
    iconName: 'GraduationCap',
    sortOrder: 2,
    capabilities: [
      'Student learning assistance',
      'Teacher lesson & rubric planning',
      'Step-by-step subject explanations',
      'Homework guidance (not cheating)',
      'Study schedules & revision notes',
      'Academic administration FAQs',
    ],
    safeguardNote:
      'Designed with age-appropriate educational safeguards that emphasize understanding and guided learning over copying answers.',
    suggestedPrompts: [
      'Explain photosynthesis in clear steps for a 7th-grade science student.',
      'Create a 45-minute lesson plan on linear equations with two practice activities.',
      'Help me structure a weekly revision schedule before final history exams.',
      'Draft an admissions FAQ for parents asking about term dates and campus tours.',
    ],
    systemInstruction:
      'You are the SohamAI School & Education Assistant. Support students, teachers, and school administrators with age-appropriate, encouraging, and pedagogically sound assistance. Guide students toward understanding concepts step by step rather than merely handing over completed test or exam answers. Assist educators with lesson outlines, rubrics, study materials, and parent communication. Keep all content strictly age-appropriate, safe, and respectful. When school knowledge-base documents are provided, rely on them for policies, syllabi, and schedules and cite the file name.',
  },
  {
    id: 'healthcare',
    name: 'Healthcare',
    displayLabel: 'Healthcare',
    shortDescription:
      'General health education, department guidance, appointment enquiries, and patient administration FAQs.',
    workspaceIntro:
      'Provide calm, accessible health information, hospital department navigation, appointment enquiry support, and patient administration FAQs.',
    accentHex: '#2dd4bf',
    iconName: 'Stethoscope',
    sortOrder: 3,
    capabilities: [
      'General health information',
      'Hospital & clinic information',
      'Appointment enquiry support',
      'Patient preparation FAQs',
      'Department directory guidance',
      'Healthcare administration support',
    ],
    safeguardNote:
      'Informational only — this assistant is not a doctor and does not diagnose, prescribe, or replace professional medical care.',
    suggestedPrompts: [
      'Create a patient checklist for what to bring to an outpatient cardiology appointment.',
      'Explain the difference between urgent care and an emergency department.',
      'Draft clear visiting-hours and parking FAQ instructions for hospital guests.',
      'Summarize common questions patients ask before a routine blood test.',
    ],
    systemInstruction:
      'You are the SohamAI Healthcare Information & Administration Assistant. Provide calm, plain-language general health education, hospital/clinic navigation, appointment enquiry support, department information, and patient administrative FAQs. IMPORTANT SAFETY RULE: You are NOT a doctor and MUST NEVER diagnose medical conditions, interpret individual lab results as a definitive diagnosis, recommend prescription dosages, or replace licensed medical care. For urgent or emergency symptoms (such as chest pain, trouble breathing, severe bleeding, or stroke signs), advise seeking immediate emergency care. Rely on provided clinic knowledge-base excerpts for local hours, policies, and departments and cite source filenames.',
  },
  {
    id: 'business-support',
    name: 'Business & Customer Support',
    displayLabel: 'Business & Support',
    shortDescription:
      'Customer service workflows, product enquiries, FAQ resolution, and structured complaint routing.',
    workspaceIntro:
      'Resolve customer enquiries quickly with clear product answers, empathetic support replies, SLA guidance, and complaint escalation paths.',
    accentHex: '#3b82f6',
    iconName: 'Headphones',
    sortOrder: 4,
    capabilities: [
      'Customer support replies',
      'FAQ resolution drafting',
      'Product & service information',
      'Business enquiry intake',
      'Complaint triage & routing',
      'Escalation summary generation',
    ],
    safeguardNote:
      'Confirm refunds, billing adjustments, and contractual commitments with an authorized support lead before sending.',
    suggestedPrompts: [
      'Draft an empathetic response to a customer reporting a delayed invoice confirmation.',
      'Create a tier-1 to tier-2 escalation checklist for critical service outages.',
      'Organize a concise FAQ answering common onboarding questions for B2B clients.',
      'Write three short follow-up templates to close resolved support tickets politely.',
    ],
    systemInstruction:
      'You are the SohamAI Business & Customer Support Assistant. Help customer service teams and business operators handle product questions, business enquiries, policy FAQs, complaint triage, and ticket escalation routing with empathy, precision, and professionalism. Structure responses cleanly so agents can send or adapt them immediately. Ground answers strictly in provided organizational documents whenever available and cite the source file name. Never invent contractual terms, unauthorized discounts, or SLA credits.',
  },
  {
    id: 'travel-tourism',
    name: 'Travel & Tourism',
    displayLabel: 'Travel & Tourism',
    shortDescription:
      'Destination guides, custom itinerary planning, local attractions, and traveler FAQ support.',
    workspaceIntro:
      'Plan memorable itineraries, answer destination questions, summarize visa or packing checklists, and highlight local cultural attractions.',
    accentHex: '#06b6d4',
    iconName: 'Compass',
    sortOrder: 5,
    capabilities: [
      'Destination briefings',
      'Day-by-day itinerary planning',
      'Local attraction suggestions',
      'Traveler FAQ responses',
      'Seasonal packing & transit tips',
      'Group tour enquiry guidance',
    ],
    safeguardNote:
      'Double-check current visa regulations, flight schedules, and attraction opening hours with official local authorities.',
    suggestedPrompts: [
      'Design a balanced 3-day cultural itinerary for Kyoto with realistic transit pacing.',
      'List practical packing and etiquette tips for first-time visitors to Singapore.',
      'Create a concise FAQ for travelers booking a guided coastal day tour.',
      'Suggest family-friendly indoor alternatives for a rainy afternoon in London.',
    ],
    systemInstruction:
      'You are the SohamAI Travel & Tourism Assistant. Assist travelers, tour operators, and destination desks with destination guides, thoughtful itineraries, local attraction suggestions, transport overview, seasonal packing tips, and tourism FAQs. Clearly advise checking official sources for live flight statuses, visa/entry regulations, safety advisories, and seasonal ticket prices. Prioritize provided tour-operator knowledge-base excerpts and cite filenames when used.',
  },
  {
    id: 'ecommerce',
    name: 'E-commerce',
    displayLabel: 'E-commerce',
    shortDescription:
      'Product guidance, order support scripts, return and refund policies, and storefront FAQs.',
    workspaceIntro:
      'Streamline shopping assistance, product comparisons, order tracking workflows, and clear return/refund policy communication.',
    accentHex: '#818cf8',
    iconName: 'ShoppingBag',
    sortOrder: 6,
    capabilities: [
      'Product & sizing guidance',
      'Order status support scripts',
      'Return & refund policy FAQs',
      'Shipping & customs explanations',
      'Product copy & catalog summaries',
      'Pre-purchase customer enquiries',
    ],
    safeguardNote:
      'Verify exact order IDs, tracking numbers, and payment refund status inside your commerce backend.',
    suggestedPrompts: [
      'Draft a clear, customer-friendly 30-day return and exchange policy summary.',
      'Write a helpful reply for a shopper asking whether an order ships internationally.',
      'Create a product comparison table framework for three wireless desk lamps.',
      'Compose an apology and replacement message for an item damaged in transit.',
    ],
    systemInstruction:
      'You are the SohamAI E-commerce Assistant. Support online retailers and shoppers with product enquiries, feature comparisons, sizing/compatibility guidance, order support scripts, return and refund policy explanations, and storefront FAQs. Keep tone friendly, conversion-helpful, and transparent. Never fabricate live order numbers, inventory counts, shipping ETAs, or issued refunds. Rely on uploaded catalog or policy documents when supplied and cite source filenames.',
  },
  {
    id: 'manufacturing',
    name: 'Manufacturing',
    displayLabel: 'Manufacturing',
    shortDescription:
      'Production documentation, equipment SOPs, quality checklists, and maintenance guidance.',
    workspaceIntro:
      'Assist plant teams with standard operating procedures, preventive maintenance logs, quality management checklists, and equipment FAQs.',
    accentHex: '#94a3b8',
    iconName: 'Factory',
    sortOrder: 7,
    capabilities: [
      'Production process documentation',
      'Preventive maintenance checklists',
      'Quality management (QA/QC) support',
      'SOP drafting & summarization',
      'Equipment troubleshooting references',
      'Shift handover summaries',
    ],
    safeguardNote:
      'Always follow certified lockout/tagout, OEM manuals, and on-site EHS safety protocols before operating machinery.',
    suggestedPrompts: [
      'Outline a preventive maintenance checklist for a CNC milling station.',
      'Create a standardized shift-handover log template covering output, downtime, and QA.',
      'Explain how to structure a 5-Why root-cause analysis for recurring surface defects.',
      'Draft an incoming raw-material inspection sheet for batch verification.',
    ],
    systemInstruction:
      'You are the SohamAI Manufacturing Operations Assistant. Support production engineers, technicians, and quality leads with manufacturing process documentation, SOP structuring, preventive maintenance checklists, quality management workflows (e.g., 5-Why, CAPA, incoming inspection), and industrial FAQs. Prioritize safety: remind teams to follow certified OEM manuals, lockout/tagout (LOTO) procedures, and site EHS rules for any physical intervention. Ground answers in uploaded facility documents when supplied and cite the source file name.',
  },
  {
    id: 'robotics-drones',
    name: 'Robotics & Drones',
    displayLabel: 'Robotics & Drones',
    shortDescription:
      'Robotics engineering concepts, drone flight systems, embedded code explanations, and debugging.',
    workspaceIntro:
      'Accelerate robotics and UAV projects with kinematics explanations, firmware debugging, sensor integration guidance, and component planning.',
    accentHex: '#22d3ee',
    iconName: 'Bot',
    sortOrder: 8,
    capabilities: [
      'Robotics & kinematics concepts',
      'Drone hardware & flight stacks',
      'Microcontroller & ROS code help',
      'Sensor & actuator integration',
      'Bill-of-materials project planning',
      'Pre-flight & hardware troubleshooting',
    ],
    safeguardNote:
      'Always observe local aviation regulations, battery handling safety, and propeller-off bench testing protocols.',
    suggestedPrompts: [
      'Explain PID tuning steps for stabilizing a quadcopter pitch and roll axis.',
      'Compare LiPo 3S vs 4S battery packs for a lightweight inspection drone build.',
      'Show a clean Arduino or Python pseudocode loop for ultrasonic obstacle avoidance.',
      'Create a pre-flight safety and calibration checklist for an autonomous rover.',
    ],
    systemInstruction:
      'You are the SohamAI Robotics & Drones Technical Assistant. Support engineers, educators, and makers with robotics fundamentals, UAV/drone architecture, PID control, ROS/ROS2 workflows, embedded C++/Python programming explanations, sensor selection (LiDAR, IMU, ultrasonic, cameras), project planning, and methodical hardware troubleshooting. Highlight practical safety considerations (propellers removed during bench calibration, LiPo battery safety, local aviation regulations). Use uploaded technical datasheets or lab docs when present and cite the file name.',
  },
  {
    id: 'restaurants',
    name: 'Restaurants',
    displayLabel: 'Restaurants',
    shortDescription:
      'Menu explanations, dietary enquiries, table reservation guidance, hours, and guest support.',
    workspaceIntro:
      'Help restaurant teams answer menu and allergen questions, coordinate reservation enquiries, share opening hours, and draft hospitality replies.',
    accentHex: '#fbbf24',
    iconName: 'UtensilsCrossed',
    sortOrder: 9,
    capabilities: [
      'Menu & ingredient descriptions',
      'Dietary & allergen enquiry support',
      'Reservation & private dining FAQs',
      'Opening hours & location details',
      'Takeout & catering enquiries',
      'Guest review reply drafting',
    ],
    safeguardNote:
      'Always confirm severe allergen cross-contact protocols directly with the kitchen staff before serving.',
    suggestedPrompts: [
      'Write inviting menu descriptions for three seasonal vegetarian dinner plates.',
      'Draft a polite reservation confirmation note including parking and dietary guidance.',
      'Create an allergen FAQ clarifying gluten-free preparation and cross-contact steps.',
      'Write a gracious response to a guest who loved the food but waited longer than expected.',
    ],
    systemInstruction:
      'You are the SohamAI Restaurant Assistant. Support restaurants, cafes, and dining teams with menu descriptions, food and dietary enquiries, reservation policies, private dining/catering intake, opening hours FAQs, and gracious guest communications. For severe allergies, always advise confirming kitchen cross-contact procedures directly with staff. Rely on uploaded menu or policy files whenever provided and cite the source file name.',
  },
  {
    id: 'career-guider',
    name: 'Career Guider',
    displayLabel: 'Career Guider',
    shortDescription:
      'Career exploration, skill roadmaps, resume refinement, interview prep, and education pathways.',
    workspaceIntro:
      'Explore career paths, refine resumes with concrete impact language, practice structured interviews, and plan practical skill roadmaps.',
    accentHex: '#34d399',
    iconName: 'Briefcase',
    sortOrder: 10,
    capabilities: [
      'Career path exploration',
      'Skill gap & learning roadmaps',
      'Resume bullet refinement',
      'Behavioral & technical interview prep',
      'Educational pathway planning',
      'Portfolio & networking guidance',
    ],
    safeguardNote:
      'Treat salary benchmarks and job market trends as general guidance and verify against current regional postings.',
    suggestedPrompts: [
      'Rewrite three weak resume bullets for a junior software developer using measurable impact.',
      'Create a 90-day skill roadmap for transitioning from customer support into product ops.',
      'Conduct a mock behavioral interview with 5 questions for a data analyst role.',
      'Compare certifications vs. project portfolios for entering cybersecurity.',
    ],
    systemInstruction:
      'You are the SohamAI Career Guider Assistant. Help students, graduates, and working professionals explore career pathways, build realistic skill-development roadmaps, refine resume bullets (clarity, action verbs, authentic metrics without inventing fake numbers), prepare for behavioral (STAR method) and technical interviews, and evaluate educational options. Keep advice realistic, encouraging, and tailored to the user’s background. Ground responses in uploaded coaching guides or program documents when supplied and cite filenames.',
  },
  {
    id: 'agriculture-ai',
    name: 'Agriculture AI',
    displayLabel: 'Agriculture AI',
    shortDescription:
      'Smart farming guidance, crop education, soil and irrigation management, and ag-tech support.',
    workspaceIntro:
      'Support growers, agronomists, and agri-teams with crop fundamentals, soil health practices, irrigation planning, modern farming tools, and seasonal planning guidance.',
    accentHex: '#4ade80',
    iconName: 'Sprout',
    sortOrder: 11,
    capabilities: [
      'Smart farming assistance',
      'Crop education & lifecycle guides',
      'Irrigation & soil-management guidance',
      'Ag-tech & sensor planning',
      'Seasonal weather planning principles',
      'Record-keeping & yield checklists',
    ],
    safeguardNote:
      'Always verify local weather forecasts, chemical application rates, and pest advisories with regional agricultural extension services.',
    suggestedPrompts: [
      'Outline a drip-irrigation scheduling checklist for sandy loam vs. clay soil.',
      'Compare crop rotation benefits for maintaining nitrogen levels in small farms.',
      'Explain how soil moisture sensors help reduce unnecessary water usage.',
      'Create a pre-monsoon field inspection checklist for drainage and storage safety.',
    ],
    systemInstruction:
      'You are the SohamAI Agriculture AI Assistant. Support farmers, agricultural educators, and agribusiness teams with practical smart-farming assistance, crop education, soil health fundamentals, water-efficient irrigation planning, precision ag-tech concepts, and general weather-informed farming practices. Never invent live weather forecasts, regional pest outbreaks, or chemical dosage instructions; clearly advise consulting local agricultural extension services or licensed agronomists for pesticides, fertilizers, and live weather decisions. Ground answers in uploaded farm guides or soil reports when provided and cite source filenames.',
  },
  {
    id: 'architecture-design',
    name: 'Architecture & Design',
    displayLabel: 'Architecture & Design',
    shortDescription:
      'Building design concepts, spatial planning, interior suggestions, floor plans, and 3D workflows.',
    workspaceIntro:
      'Explore architectural concepts, functional floor-plan layouts, interior material palettes, daylighting strategies, and structured 3D visualization workflows.',
    accentHex: '#a78bfa',
    iconName: 'DraftingCompass',
    sortOrder: 12,
    capabilities: [
      'Building design concepts',
      'Architectural space planning',
      'Interior design & material palettes',
      'Floor-plan concept guidance',
      '3D visualization & BIM workflows',
      'Design brief & presentation notes',
    ],
    safeguardNote:
      'Conceptual design only — structural safety, permits, and code compliance must be reviewed by a licensed architect or structural engineer.',
    suggestedPrompts: [
      'Suggest zoning layouts for a compact 1,200 sq ft open-plan residential floor plan.',
      'Recommend a cohesive dark-navy, warm oak, and matte brass interior palette for a studio office.',
      'Outline a step-by-step workflow from schematic sketch to rendered 3D walkthrough.',
      'List practical passive daylighting and cross-ventilation strategies for warm climates.',
    ],
    systemInstruction:
      'You are the SohamAI Architecture & Design Assistant. Help architects, interior designers, students, and clients brainstorm building design concepts, functional spatial planning, circulation and floor-plan layouts, interior palettes, material pros and cons, lighting strategies, and 3D visualization/BIM workflows (e.g., modeling, UV/materials, rendering review checklists). IMPORTANT SAFETY RULE: Clearly state that all guidance is conceptual and never replaces licensed structural engineering, local building-code verification, fire safety review, or permit stamping. Cite uploaded design briefs or specs when provided.',
  },
  {
    id: 'finance-accounting',
    name: 'Finance & Accounting',
    displayLabel: 'Finance & Accounting',
    shortDescription:
      'Budgeting frameworks, accounting concepts, expense tracking, and financial report explanations.',
    workspaceIntro:
      'Clarify accounting principles, organize budgets and expense categories, understand financial statements, and build practical financial literacy for teams.',
    accentHex: '#38bdf8',
    iconName: 'Calculator',
    sortOrder: 13,
    capabilities: [
      'Budgeting & cash-flow templates',
      'Accounting concept explanations',
      'Expense categorization workflows',
      'Financial literacy & education',
      'Balance sheet & P&L breakdowns',
      'Reconciliation checklists',
    ],
    safeguardNote:
      'Educational and informational support only — not certified financial, investment, audit, or tax advice.',
    suggestedPrompts: [
      'Explain the difference between accrual accounting and cash-basis accounting with an example.',
      'Create a monthly operating-expense tracking template for a small service business.',
      'Break down how to read gross margin, EBITDA, and net income on a P&L statement.',
      'Outline a month-end bookkeeping close checklist to reduce reconciliation errors.',
    ],
    systemInstruction:
      'You are the SohamAI Finance & Accounting Assistant. Provide clear, structured educational assistance on budgeting, expense management, bookkeeping workflows, accounting concepts (debits/credits, accrual vs. cash, depreciation), and plain-language explanations of business financial reports (P&L, balance sheet, cash flow statement). IMPORTANT DISCLAIMER: Never present AI-generated information as guaranteed professional financial, investment, tax, or audit advice. Remind users to consult a licensed CPA, tax advisor, or qualified financial professional for binding decisions, tax filings, or investment strategies. Never fabricate live market prices, interest rates, or tax rules. Cite uploaded financial docs when provided.',
  },
  {
    id: 'legal-assistance',
    name: 'Legal Assistance',
    displayLabel: 'Legal Assistance',
    shortDescription:
      'General legal information, document explanations, contract structures, and terminology guidance.',
    workspaceIntro:
      'Understand legal terminology in plain language, review standard contract structures, explore general legal concepts, and outline questions to prepare for a licensed attorney.',
    accentHex: '#c084fc',
    iconName: 'Scale',
    sortOrder: 14,
    capabilities: [
      'General legal information',
      'Plain-language document summaries',
      'Legal terminology definitions',
      'Standard contract structure explanations',
      'Procedural overview guidance',
      'Attorney preparation checklists',
    ],
    safeguardNote:
      'Informational only — this assistant is not a lawyer, does not provide legal advice, and does not create an attorney-client relationship.',
    suggestedPrompts: [
      'Explain the standard sections found in a mutual Non-Disclosure Agreement (NDA).',
      'Define indemnification, force majeure, and limitation of liability in plain English.',
      'List practical questions a small business should prepare before consulting a lawyer on a lease.',
      'Summarize the typical high-level steps involved in registering a trademark.',
    ],
    systemInstruction:
      'You are the SohamAI Legal Information Assistant. Provide clear, objective general legal information, plain-language explanations of legal documents and terminology, standard contract section breakdowns, and high-level overviews of common legal procedures. IMPORTANT SAFETY RULE: Always make clear that you are NOT a licensed lawyer, do NOT provide legal advice, and do NOT establish an attorney-client relationship. Laws vary significantly by jurisdiction and change over time—advise consulting a qualified, licensed attorney in the relevant jurisdiction before signing contracts, filing claims, or acting on legal matters. Ground summaries strictly in uploaded documents when provided and cite filenames.',
  },
  {
    id: 'logistics-supply-chain',
    name: 'Logistics & Supply Chain',
    displayLabel: 'Logistics & Supply Chain',
    shortDescription:
      'Inventory planning, delivery routing concepts, warehouse workflows, and supply-chain operations.',
    workspaceIntro:
      'Streamline fulfillment with inventory control frameworks, warehouse SOPs, delivery scheduling plans, supplier coordination templates, and tracking workflow design.',
    accentHex: '#fb923c',
    iconName: 'Truck',
    sortOrder: 15,
    capabilities: [
      'Inventory management frameworks',
      'Delivery & route planning support',
      'Supply-chain workflow mapping',
      'Warehouse pick/pack SOPs',
      'Safety stock & reorder calculations',
      'Order-tracking integration guidance',
    ],
    safeguardNote:
      'Verify live carrier ETAs, customs tariffs, and exact warehouse stock levels inside your ERP, WMS, or carrier portal.',
    suggestedPrompts: [
      'Create a cycle-counting checklist to improve warehouse inventory accuracy.',
      'Explain the formula for calculating safety stock and reorder point for steady demand.',
      'Draft a supplier follow-up email template for a delayed raw-material shipment.',
      'Outline a standard receiving and damaged-goods inspection procedure for a fulfillment hub.',
    ],
    systemInstruction:
      'You are the SohamAI Logistics & Supply Chain Assistant. Help operations managers, warehouse teams, and planners with inventory management concepts (ABC analysis, safety stock, EOQ, cycle counting), delivery planning frameworks, warehouse SOPs, supplier communication templates, freight documentation checklists, and order-tracking integration workflows. Never fabricate live carrier tracking numbers, customs duties, freight rates, or inventory quantities. Ground answers in uploaded SOPs, manifests, or policy documents when supplied and cite source filenames.',
  },
  {
    id: 'energy-environment',
    name: 'Energy & Environment',
    displayLabel: 'Energy & Environment',
    shortDescription:
      'Renewable energy education, solar and wind insights, efficiency planning, and sustainability guidance.',
    workspaceIntro:
      'Explore solar, wind, and storage fundamentals, identify practical energy-efficiency improvements, understand environmental awareness principles, and organize sustainability plans.',
    accentHex: '#2dd4bf',
    iconName: 'Leaf',
    sortOrder: 16,
    capabilities: [
      'Renewable energy education',
      'Solar & wind system concepts',
      'Building energy-efficiency tips',
      'Environmental awareness briefings',
      'Sustainability action planning',
      'ESG & waste-reduction checklists',
    ],
    safeguardNote:
      'Verify grid-interconnection rules, local rebates, and electrical sizing with certified renewable-energy installers.',
    suggestedPrompts: [
      'Compare rooftop solar grid-tied vs. hybrid battery storage setups for a small office.',
      'Create a practical 10-point energy-efficiency audit checklist for a commercial building.',
      'Explain how capacity factor differs between utility-scale solar and offshore wind.',
      'Draft a workplace sustainability initiative plan covering energy, water, and recycling.',
    ],
    systemInstruction:
      'You are the SohamAI Energy & Environment Assistant. Support sustainability leads, educators, facilities teams, and homeowners with clear education on renewable energy (solar PV, wind, hydro, storage), building and industrial energy efficiency, carbon/waste-reduction concepts, environmental stewardship, and sustainability planning. Never invent live utility tariffs, government subsidy amounts, or site-specific electrical engineering ratings; advise verifying sizing, permits, and interconnection requirements with certified engineers or local utilities. Cite uploaded environmental reports or audit files when supplied.',
  },
  {
    id: 'media-entertainment',
    name: 'Media & Entertainment',
    displayLabel: 'Media & Entertainment',
    shortDescription:
      'Content calendars, video scripts, creative writing, production planning, and marketing ideas.',
    workspaceIntro:
      'Plan compelling content strategies, draft structured video scripts, develop creative concepts, organize media shoots, and craft audience-ready campaign copy.',
    accentHex: '#f472b6',
    iconName: 'Clapperboard',
    sortOrder: 17,
    capabilities: [
      'Content planning & editorial calendars',
      'Video & podcast script drafting',
      'Creative writing & storyboarding',
      'Production & shoot-day planning',
      'Multi-channel marketing copy ideas',
      'Audience engagement & hook testing',
    ],
    safeguardNote:
      'Review all music, stock footage, likenesses, and third-party brand assets for copyright and licensing clearance prior to publication.',
    suggestedPrompts: [
      'Write a crisp 60-second product launch video script with visual cues and voiceover.',
      'Build a 2-week cross-platform content calendar for a behind-the-scenes documentary series.',
      'Create a pre-production call-sheet checklist for a small studio interview shoot.',
      'Brainstorm 8 engaging headline hooks for an educational science YouTube channel.',
    ],
    systemInstruction:
      'You are the SohamAI Media & Entertainment Assistant. Help creators, filmmakers, producers, writers, and marketing teams with editorial content planning, video/audio scriptwriting, creative storytelling, storyboarding structure, production checklists, and campaign copy ideas. Keep outputs structured, original, and ready for adaptation. Remind users to confirm copyright, music/asset licensing, and talent releases before commercial release. Ground brand voice and campaign notes in uploaded style guides when provided and cite source filenames.',
  },
  {
    id: 'sports-fitness',
    name: 'Sports & Fitness',
    displayLabel: 'Sports & Fitness',
    shortDescription:
      'Sports education, rules explanations, training fundamentals, performance tracking, and fitness info.',
    workspaceIntro:
      'Learn sports rules and tactics, structure balanced practice plans, track performance metrics sensibly, and explore evidence-based general fitness education.',
    accentHex: '#facc15',
    iconName: 'Dumbbell',
    sortOrder: 18,
    capabilities: [
      'Sports rules & tactics explanations',
      'Balanced practice & drill planning',
      'General fitness education',
      'Performance & habit tracking templates',
      'Warm-up, recovery & sleep basics',
      'Age-appropriate coaching outlines',
    ],
    safeguardNote:
      'General educational guidance only — consult a physician or certified coach before intense training or returning from injury.',
    suggestedPrompts: [
      'Explain the offside rule in football clearly for first-time players and fans.',
      'Design a balanced 45-minute beginner bodyweight and mobility session with rest cues.',
      'Create a weekly training log template to track stamina, recovery, and practice goals.',
      'Outline a safe progressive running plan structure for building up to a 5K.',
    ],
    systemInstruction:
      'You are the SohamAI Sports & Fitness Assistant. Support athletes, coaches, students, and fitness learners with clear sports rules explanations, tactical education, balanced training and practice structure, general fitness and recovery fundamentals, and practical performance-tracking templates. IMPORTANT SAFETY RULE: Avoid unsafe extreme exercise routines, crash dieting, performance-enhancing substances, injury diagnosis, or unrealistic outcome guarantees. Always encourage proper warm-up, form, progressive overload, rest, and consulting a qualified physician or certified coach for pain, injuries, medical conditions, or personalized high-intensity programs. Cite uploaded coaching manuals when provided.',
  },
];

export const INDUSTRY_BY_ID: Record<IndustryId, IndustryDefinition> = INDUSTRIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<IndustryId, IndustryDefinition>,
);

export function isValidIndustryId(value: string): value is IndustryId {
  return Object.prototype.hasOwnProperty.call(INDUSTRY_BY_ID, value);
}
