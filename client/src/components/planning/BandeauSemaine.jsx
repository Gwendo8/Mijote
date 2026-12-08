import { formatNombre, resumeSemaine } from '../../utils/planning.js';

// PC : le résumé de la semaine en bandeau sous la navigation : total, moyenne, protéines, lignes à compléter,
// et une mini-barre par jour (aujourd'hui en tomate). Les lignes sans calories ne sont pas comptées, et on le dit.
export default function BandeauSemaine({ week, aujourdhui }) {
  const resume = resumeSemaine(week);
  const max = Math.max(...week.days.map((day) => day.totalCalories || 0));
  const parJour =
    resume.joursRemplis > 0 ? Math.round(resume.proteins / resume.joursRemplis) : null;
  return (
    <section
      aria-label="Résumé de la semaine"
      className="flex items-center rounded-panneau bg-surface px-1.5 py-2.5"
    >
      {resume.joursRemplis === 0 ? (
        <p className="px-5.5 font-text text-ui">Rien de prévu cette semaine.</p>
      ) : (
        <>
          <Stat libelle="Total de la semaine" valeur={formatNombre(resume.calories)} unite="kcal" />
          <Stat
            libelle={`Moyenne par jour prévu (${resume.joursRemplis} ${resume.joursRemplis > 1 ? 'jours' : 'jour'})`}
            valeur={formatNombre(resume.moyenne)}
            unite="kcal"
          />
          <Stat
            libelle="Protéines"
            valeur={`${formatNombre(resume.proteins)} g`}
            unite={`soit ${formatNombre(parJour)} g par jour`}
            couleur="text-prot-texte"
          />
          <div className="flex min-w-0 flex-col border-l border-trait px-5.5">
            <small className="text-libelle whitespace-nowrap text-encre-2">À compléter</small>
            <b className="text-[17px] leading-tight font-bold whitespace-nowrap">
              {resume.inconnues > 0
                ? `${resume.inconnues} ${resume.inconnues > 1 ? 'lignes' : 'ligne'} sans calories`
                : 'Rien à compléter'}
            </b>
          </div>
        </>
      )}
      <div aria-hidden="true" className="ml-auto flex h-10 items-end gap-1.25 pr-4.5">
        {week.days.map((day) => (
          <i
            key={day.date}
            className={`block w-3 rounded-[3px] ${
              day.totalCalories > 0
                ? day.date === aujourdhui
                  ? 'bg-tomate'
                  : 'bg-tirets'
                : 'border-[1.5px] border-dashed border-tirets'
            }`}
            style={{
              height: day.totalCalories > 0 && max > 0 ? (day.totalCalories / max) * 40 : 4,
            }}
          />
        ))}
      </div>
    </section>
  );
}

function Stat({ libelle, valeur, unite, couleur = '' }) {
  return (
    <div className="flex min-w-0 flex-col border-l border-trait px-5.5 first:border-l-0">
      <small className="text-libelle whitespace-nowrap text-encre-2">{libelle}</small>
      <b
        className={`text-[22px] leading-tight font-extrabold tracking-tight whitespace-nowrap tabular-nums ${couleur}`}
      >
        {valeur}{' '}
        <span className="text-libelle font-medium tracking-normal text-encre-2">{unite}</span>
      </b>
    </div>
  );
}
