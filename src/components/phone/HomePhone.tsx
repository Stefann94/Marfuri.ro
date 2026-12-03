import { getImageProps, type StaticImageData } from "next/image";
import { listOpenLoads, listOpenTrucks } from "@/lib/cereri";
import camionImg from "../../../public/brand/hero-camion.webp";
import marfaImg from "../../../public/brand/hero-marfa.webp";
import { ChoiceCards } from "./ChoiceCards";
import { loadsOf, trucksOf } from "./ui";

const EMPTY = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

/** Poza se descarcă doar pe telefon (pe PC rămâne un pixel gol). */
function PhonePhoto({ src }: { src: StaticImageData }) {
  const { props } = getImageProps({ src, alt: "", sizes: "170vw", quality: 75 });
  return (
    <picture>
      <source media="(max-width: 767px)" srcSet={props.srcSet} sizes={props.sizes} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={EMPTY} alt="" width={props.width} height={props.height} decoding="async" fetchPriority="high" />
    </picture>
  );
}

/** Hero-ul primei pagini pe telefon: o singură alegere. */
export async function HomePhone() {
  const [loads, trucks] = await Promise.all([listOpenLoads({ page: 1 }), listOpenTrucks({ page: 1 })]);
  return (
    <div className="t-home t-tel">
      <div className="t-choose">
        <h1 className="t-h1">Ce ai?</h1>
        <ChoiceCards loads={loadsOf(loads.total)} trucks={trucksOf(trucks.total)} camion={<PhonePhoto src={camionImg} />} marfa={<PhonePhoto src={marfaImg} />} />
      </div>
    </div>
  );
}
