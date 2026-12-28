interface LegalPageProps {
  readonly title: string;
  readonly sections: readonly (readonly [string, string])[];
}

export function LegalPage({ title, sections }: LegalPageProps) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-16 sm:px-8">
      <h1 className="text-4xl sm:text-5xl">{title}</h1>
      <p className="mt-4 rounded-field bg-amber-soft px-4 py-3 text-sm text-amber">
        Texte provisoire, à faire valider par un juriste avant l&apos;ouverture du service.
      </p>
      {sections.map(([heading, text]) => (
        <section key={heading} className="mt-10">
          <h2 className="text-2xl">{heading}</h2>
          <p className="mt-3 text-soft">{text}</p>
        </section>
      ))}
    </article>
  );
}
