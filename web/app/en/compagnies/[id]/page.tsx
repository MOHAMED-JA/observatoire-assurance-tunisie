import Page, { generateMetadata as meta, generateStaticParams as ids } from "@/app/[locale]/compagnies/[id]/page";

type Props = { params: Promise<{ id: string }> };
const withLocale = (p: Props["params"]) => p.then(({ id }) => ({ locale: "en" as const, id }));

export const dynamicParams = false;
export const generateStaticParams = () => ids();
export const generateMetadata = ({ params }: Props) => meta({ params: withLocale(params) });

export default function EnglishCompanyPage({ params }: Props) {
  return <Page params={withLocale(params)} />;
}
