//! # this for seo & geo

type JsonLdProps = {
  siteUrl: string;
};

export default function JsonLd({ siteUrl }: JsonLdProps) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": `${siteUrl}/#person`,
        name: "MR_ROBOT",
        alternateName: "mr_robot.io",
        url: siteUrl,
        jobTitle: "Web Developer & Technology Specialist",
        knowsAbout: [
          "Web Development",
          "Next.js",
          "TypeScript",
          "React",
          "Web Application Development",
          "UI/UX Design",
          "Logo Design",
          "Digital Business Cards",
          "Mobile Phones",
          "Laptops",
          "Gaming Consoles",
          "Hardware Repair",
          "Software Troubleshooting",
        ],
        worksFor: {
          "@id": `${siteUrl}/#organization`,
        },
      },
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: "MR_ROBOT",
        alternateName: "MR_ROBOT Digital & Technology",
        url: siteUrl,
        description:
          "ارائه خدمات طراحی و توسعه وب، طراحی دیجیتال، فروش تجهیزات الکترونیکی و تعمیرات تخصصی دستگاه‌های دیجیتال.",
        logo: `${siteUrl}/logo.png`,
        image: `${siteUrl}/og-image.jpg`,
        knowsAbout: [
          "Web Development",
          "Digital Design",
          "Electronics",
          "Mobile Phones",
          "Laptops",
          "Gaming Consoles",
          "Hardware and Software Repair",
        ],
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
      }}
    />
  );
}