// Page « nue » (graphique intégré, présentation) : en-tête, pied de page et barre d'onglets masqués.
export function BarePage() {
  return (
    <style>{`body > header, body > footer, [data-testid="tab-bar"], body > a[href="#contenu"] { display: none !important; }
main#contenu { max-width: none !important; padding: 0 !important; }`}</style>
  );
}
