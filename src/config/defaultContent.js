export const DEFAULT_SITE_CONTENT = {
  home: {
    kicker: "Independent editing & post-production",
    headlineLine1: "Make the",
    headlineEmphasis: "moment",
    headlineLine2: "mean more.",
    subheadline:
      "Campaign films, brand stories, and short-form edits shaped with a clear point of view.",
    selectedTitle: "Made to",
    selectedEmphasis: "move.",
    servicesTitle: "Editing is where",
    servicesEmphasis: "the story finds its shape.",
    servicesDescription:
      "From the first assembly to the final master, each decision serves the story and its intended audience.",
    approachTitle: "Clarity at every",
    approachEmphasis: "stage of the cut.",
    approachDescription:
      "Good post-production starts by understanding what the film needs to do. The edit then moves through a shared brief, a shaped cut, feedback, and an agreed delivery.",
    closingKicker: "Have a film in mind?",
    closingTitle: "Let's find its",
    closingEmphasis: "next frame.",
  },
  services: [
    {
      id: "commercial-editing",
      number: "01",
      name: "Commercial editing",
      summary: "A clear, paced campaign film shaped from the material you have.",
      includes: [
        "Story assembly and edit",
        "Review-led refinement",
        "Agreed master delivery",
      ],
      workCategory: "Commercial",
    },
    {
      id: "social-content",
      number: "02",
      name: "Short-form content",
      summary:
        "Focused cut-downs and vertical edits, made for their intended placement.",
      includes: [
        "Short-form edits",
        "Aspect-ratio adaptations",
        "Channel-ready exports",
      ],
      workCategory: "Social Media Content",
    },
    {
      id: "motion-graphics",
      number: "03",
      name: "Motion & titles",
      summary:
        "Graphic movement that clarifies the message and belongs in the picture.",
      includes: [
        "Titles and supers",
        "Story-supporting graphics",
        "Motion integrated into the cut",
      ],
      workCategory: "Promotional Video",
    },
    {
      id: "colour-finishing",
      number: "04",
      name: "Colour & finishing",
      summary:
        "A considered final pass across picture, sound, and delivery requirements.",
      includes: [
        "Colour balancing and grade",
        "Sound polish",
        "Final export preparation",
      ],
      workCategory: "Video Editing",
    },
  ],
  about: {
    kicker: "The thinking behind Big Day",
    headlineLine1: "Design the frame.",
    headlineEmphasis: "Find the feeling.",
    lead:
      "Big Day brings a design-led eye to video editing: attentive to what the story needs, what the audience sees, and how each moment connects.",
    evolutionTitle: "From graphic form to",
    evolutionEmphasis: "moving image.",
    evolutionCopy:
      "A background in graphic design led into UX design and, in turn, video editing. That path continues to inform the work: composition, hierarchy, and the viewer's experience are considered alongside timing, sound, and story.",
  },
  contact: {
    email: "hello@bigday.com",
    bookingEmail: "studio@bigday.com",
    locationNote: "Remote & studio collaboration",
  },
  seo: {
    siteTitle: "Big Day — Video Editing & Post-Production",
    defaultDescription:
      "Explore published films, campaign edits, and short-form work shaped by Big Day.",
  },
};

export function mergeSiteContent(remote) {
  if (!remote || typeof remote !== "object") return DEFAULT_SITE_CONTENT;
  return {
    home: { ...DEFAULT_SITE_CONTENT.home, ...(remote.home || {}) },
    services:
      Array.isArray(remote.services) && remote.services.length > 0
        ? remote.services
        : DEFAULT_SITE_CONTENT.services,
    about: { ...DEFAULT_SITE_CONTENT.about, ...(remote.about || {}) },
    contact: { ...DEFAULT_SITE_CONTENT.contact, ...(remote.contact || {}) },
    seo: { ...DEFAULT_SITE_CONTENT.seo, ...(remote.seo || {}) },
  };
}
