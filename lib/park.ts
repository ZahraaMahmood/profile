export const attractions = [
  {
    id: "backend",
    name: "Backend Works",
    category: "Backend engineering",
    caption: "APIs, payments & content pipelines",
    x: -7.2,
    z: -3.6,
    stop: [-5.1, -0.9],
    color: "#FFD1DC",
    headline: "Keep the data moving",
    description: "At 1001, I built backend services for streaming content and subscriptions. These workflows bring together external providers, payment events, and the data people see in the app.",
    exhibits: [
      { title: "Streaming catalog pipeline", text: "Normalize external metadata and synchronize content changes across Brightcove, Airtable, Cloudinary, and the platform database." },
      { title: "Subscription lifecycle", text: "Handle upgrades, downgrades, and asynchronous payment events across Stripe, Switch, app stores, and ISP subscriptions." },
      { title: "Content discovery", text: "Work on Meilisearch, multilingual Strapi layouts, and SEO improvements for a streaming catalog." },
    ],
    stack: ["TypeScript", "Node.js", "NestJS", "PostgreSQL", "Strapi", "Meilisearch"],
  },
  {
    id: "cloud",
    name: "Cloud Pier",
    category: "Cloud engineering",
    caption: "AWS event flows & operations",
    x: 6.2,
    z: -4.4,
    stop: [4.2, -1.5],
    color: "#ADD8E6",
    headline: "Follow an event through AWS",
    description: "My AWS work at 1001 spans microservices, live streaming, and cloud operations. I hold the AWS Solutions Architect Associate and Cloud Practitioner certifications.",
    exhibits: [
      { title: "ISP subscription events", text: "Use Amazon SQS to move subscription events between services and DynamoDB to record user activity." },
      { title: "Services in production", text: "Work across ECS, EC2, and S3. Use CloudWatch to investigate failures and trace behavior across service boundaries." },
      { title: "Live match workflows", text: "Work on the AWS media, Brightcove, and Airtable integrations that support live match operations." },
    ],
    stack: ["AWS", "SQS", "DynamoDB", "ECS", "S3", "CloudWatch"],
  },
  {
    id: "ai",
    name: "AI Lab",
    category: "Interactive AI exhibit",
    caption: "Retrieval, grounding & evaluation",
    x: 6.5,
    z: 4.8,
    stop: [4.1, 3.0],
    color: "#ECDDF5",
    headline: "See what grounds an answer",
    description: "Try a small retrieval demo built for this portfolio. It searches a curated set of notes about my work, shows the evidence it found, and reports when the evidence is insufficient.",
    exhibits: [
      { title: "Retrieval", text: "Rank short passages by matching terms in the question, then show the top matches." },
      { title: "Grounding", text: "Build the response from the highest-ranked source and show which document supports it." },
      { title: "Evaluation", text: "Compare the top match with an expected source for each sample question, including a question the dataset cannot answer." },
    ],
    stack: ["Information retrieval", "Grounding", "Evaluation"],
  },
] as const;

export type Attraction = (typeof attractions)[number];
export type AttractionId = Attraction["id"];

const documents = [
  { id: "catalog", title: "Catalog synchronization", terms: ["catalog", "metadata", "content", "brightcove", "airtable", "cloudinary", "ingestion", "sync"], answer: "At 1001, provider content was normalized and mapped before changes propagated to Brightcove, Airtable, Cloudinary, and the platform database." },
  { id: "events", title: "AWS event processing", terms: ["aws", "sqs", "events", "queues", "dynamodb", "isp", "queued"], answer: "At 1001, Amazon SQS supported ISP subscription workflows, and DynamoDB recorded user events." },
  { id: "payments", title: "Payment integrations", terms: ["stripe", "switch", "payments", "billing", "renewals", "checkout", "upgrades"], answer: "Zahraa worked on payment and subscription flows involving Stripe, Switch, app stores, upgrades, and downgrades." },
];

export const sampleQuestions = [
  { question: "How did you sync catalog metadata?", expected: "catalog" },
  { question: "Where did you use SQS?", expected: "events" },
  { question: "Which payment systems used Stripe?", expected: "payments" },
  { question: "What was the revenue last year?", expected: null },
];

export function retrieve(question: string) {
  const words = new Set(question.toLowerCase().match(/[a-z0-9]+/g));
  return documents
    .map((doc) => ({ ...doc, score: doc.terms.filter((term) => words.has(term)).length }))
    .filter((doc) => doc.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);
}
