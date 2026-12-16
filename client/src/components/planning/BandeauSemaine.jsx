import { formatNombre, resumeSemaine } from '../../utils/planning.js';

// PC : le résumé de la semaine en bandeau sous la navigation : total, moyenne, protéines, lignes à compléter,
// et une mini-barre par jour (aujourd'hui en tomate). Les lignes sans calories ne sont pas comptées, et on le dit.
// Les quatre chiffres tiennent sur une ligne quand le bandeau fait au moins 960 px (requête de conteneur :
// la largeur du bandeau, pas celle de l'écran) ; en dessous ils passent en deux lignes de deux.
export default function BandeauSemaine({ week, aujourdhui }) {
  const resume = resumeSemaine(week);
  const max = Math.max(...week.days.map((day) => day.totalCalories || 0));
  const parJour =
    resume.joursRemplis > 0 ? Math.round(resume.proteins / resume.joursRemplis) : null;
  return (
    <section
      aria-label="Résumé de la semaine"
      className="@container rounded-panneau bg-surface px-1.5 py-2.5"
    >
      <div className="flex items-center">
        {resume.joursRemplis === 0 ? (
          <p className="px-5.5 font-text text-ui">Rien de prévu cette semaine.</p>
        ) : (
          <div className="grid flex-1 grid-cols-2 gap-y-3 @[60rem]:grid-cols-4">
            <Stat
              libelle="Total de la semaine"
              valeur={formatNombre(resume.calories)}
              unite="kcal"
            />
            <Stat
              libelle={`Moyenne par jour prévu (${resume.joursRemplis} ${resume.joursRemplis > 1 ? 'jours' : 'jour'})`}
              valeur={formatNombre(resume.moyenne)}
              unite="kcal"
            />
            {resume.proteinesInconnues ? (
              <Stat libelle="Protéines" valeur="Inconnues" unite="" couleur="text-encre-2" />
            ) : (
              <Stat
                libelle={resume.proteinesAuMoins ? 'Protéines (au moins)' : 'Protéines'}
                valeur={`${formatNombre(resume.proteins)} g`}
                unite={`soit ${formatNombre(parJour)} g par jour`}
                couleur="text-prot-texte"
              />
            )}
            <div className="flex min-w-0 flex-col border-l border-trait px-5.5">
              <small className="text-libelle text-encre-2">À compléter</small>
              <b className="text-[17px] leading-tight font-bold">
                {resume.inconnues > 0
                  ? `${resume.inconnues} ${resume.inconnues > 1 ? 'lignes' : 'ligne'} sans calories`
                  : 'Rien à compléter'}
              </b>
            </div>
          </div>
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
      </div>
    </section>
  );
}

function Stat({ libelle, valeur, unite, couleur = '' }) {
  return (
    <div className="flex min-w-0 flex-col border-l border-trait px-5.5 first:border-l-0 nth-3:border-l-0 @[60rem]:nth-3:border-l">
      <small className="text-libelle text-encre-2">{libelle}</small>
      <b
        className={`text-[22px] leading-tight font-extrabold tracking-tight tabular-nums ${couleur}`}
      >
        <span className="whitespace-nowrap">{valeur}</span>{' '}
        <span className="text-libelle font-medium tracking-normal text-encre-2">{unite}</span>
      </b>
    </div>
  );
}
