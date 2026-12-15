import type { Metadata } from "next";
import { Band } from "@/components/Band";
import { CereriShell } from "@/components/cereri/pages";
import { CalculatorLdm } from "@/components/instrumente/CalculatorLdm";
import s from "@/components/instrumente/CalculatorLdm.module.css";

export const metadata: Metadata = {
  title: "Calculator LDM și paleți",
  description: "Câți metri de podea (LDM) ocupă paleții tăi într-o remorcă de 13,6 m și ce camion îți trebuie. EUR, industrial sau altă mărime, cu stivuire.",
  alternates: { canonical: "/instrumente/calculator-ldm" },
};

export default function LdmPage() {
  return (
    <CereriShell band={<Band crumbs={<>Acasă / Instrumente / Calculator LDM și paleți</>} title="Calculator LDM și paleți" sub="Câți metri din remorcă ocupă marfa ta și ce camion îți trebuie." />}>
      <div className="pt-6 pb-[70px] md:pt-7">
        <CalculatorLdm />
        <section className={`${s.soft} ${s.how}`}>
          <h2>Ce e LDM?</h2>
          <p>
            Metrul de podea (LDM, „loading meter”) e lungimea din remorcă pe care o ocupă marfa, pe toată lățimea ei de 2,4 m. Așa se socotește prețul la marfa care nu umple un camion întreg.
          </p>
          <table>
            <thead>
              <tr>
                <th>Palet</th>
                <th>Un palet</th>
                <th>Încap într-un TIR</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>EUR, 120 × 80 cm</td>
                <td>0,4 LDM</td>
                <td>33</td>
              </tr>
              <tr>
                <td>Industrial, 120 × 100 cm</td>
                <td>0,5 LDM</td>
                <td>26</td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>
    </CereriShell>
  );
}
