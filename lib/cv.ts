import { config } from "./config";

// The words of the CV, on the site and in the PDF. After a change, make the PDF again: see "The CV" in README.md.
type Entry = { title: string; role?: string; year?: string; lines: string[] };

export const cv: { is: string[]; sections: { label: string; entries: Entry[] }[] } = {
  is: ["Photographer", config.city],
  sections: [
    {
      label: "Profile",
      entries: [
        {
          title: "Photographer and Software Engineer",
          lines: ["Photographing streets and everyday life close to home. Open to assisting on any shoot, from editorial and documentary to sports and events."],
        },
      ],
    },
    { label: "Available", entries: [{ title: "Evenings and Weekends", lines: ["Transportation covered. Can lift and carry gear."] }] },
    {
      label: "On set",
      entries: [
        {
          title: "Organized, Calm and Good with Tech",
          lines: [
            "Careful with files: can automate sorting, renaming and backups.",
            "Calm when things break: on call for live systems at work.",
            "Comfortable with cameras, laptops and cables. Ready to learn your setup.",
            "Familiar with media access: built World Racing Group’s credentialing app.",
          ],
        },
      ],
    },
    {
      label: "Photography",
      entries: [
        {
          title: "Independent Photographer",
          year: "2026–Present",
          lines: ["Latest series: After Snowfall, snow-covered streets at night.", "Next series: south Minneapolis storefronts, signs and winter light."],
        },
      ],
    },
    { label: "Gear", entries: [{ title: "Canon EOS M50 Mark II", lines: ["15–45mm lens. LightCraft for photo editing."] }] },
    {
      label: "Work",
      entries: [
        {
          title: "World Racing Group",
          role: "Software Engineer",
          year: "2025–Present",
          lines: [
            "Built the company’s first app for media credentials and track access.",
            "Launched its first staff intranet and made its rules app 50–60% faster.",
            "Replaced manual releases with automated testing and deployment.",
          ],
        },
        {
          title: "Minnesota Twins",
          role: "Software Engineer Intern",
          year: "2023",
          lines: ["Built a React web app that replaced manual archive lookups.", "Rebuilt the archive system, a roughly 10x improvement over the old site."],
        },
        {
          title: "Oasis Midtown Global Market",
          role: "Software Engineer Intern",
          year: "2021–2023",
          lines: ["Kept the online store and its Stripe checkout running.", "Used Python to turn pricing data into charts that informed marketing."],
        },
      ],
    },
    { label: "Education", entries: [{ title: "Metropolitan State University", year: "2024", lines: ["B.S. in Computer Science"] }] },
  ],
};
