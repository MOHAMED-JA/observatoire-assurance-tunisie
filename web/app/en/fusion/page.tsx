import Page, { generateMetadata as meta } from "@/app/[locale]/fusion/page";

const params = Promise.resolve({ locale: "en" as const });

export const generateMetadata = () => meta({ params });

export default function EnglishPage() {
  return <Page params={params} />;
}
