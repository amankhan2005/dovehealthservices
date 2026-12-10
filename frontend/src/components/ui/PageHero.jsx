/**
 * Inner-page header.
 *
 * Layouts
 * - no image: title (with optional sub text in a right-hand column), the dove
 *   line-mark set large and faint behind it
 * - image: title + sub text on the left, the photo filling the right half of
 *   the header to the window edge (unveils on load)
 *
 * `breadcrumb` is the page's existing breadcrumb string ("A > B > C").
 * `eyebrow` is used on pages that had a label instead of a breadcrumb.
 * `title` and `children` (sub text) are rendered as given.
 */
export default function PageHero({ breadcrumb, eyebrow, title, children, image }) {
  const crumbs = breadcrumb ? breadcrumb.split(">").map((c) => c.trim()) : null;

  const lead = (
    <>
      {crumbs && (
        <nav aria-label="Breadcrumb">
          <ol className="dh-breadcrumb">
            {crumbs.map((crumb, i) => (
              <li key={crumb}>
                {i > 0 && (
                  <span className="sep" aria-hidden="true">
                    /
                  </span>
                )}
                <span>{crumb}</span>
              </li>
            ))}
          </ol>
        </nav>
      )}
      {eyebrow && <p className="dh-kicker">{eyebrow}</p>}
    </>
  );

  if (image) {
    return (
      <section className="dh-page-head dh-page-head--media">
        <div className="dh-page-head__layout">
          <div className="dh-page-head__text">
            {lead}
            <h1 className="dh-h1 dh-page-head__title">{title}</h1>
            {children && <p className="dh-lead dh-page-head__sub">{children}</p>}
          </div>
          <figure className="dh-page-head__media" style={{ "--dh-focus": image.focus || "50% 40%" }}>
            <img src={image.src} alt={image.alt || ""} fetchPriority="high" decoding="async" />
          </figure>
        </div>
      </section>
    );
  }

  return (
    <section className="dh-page-head">
      <span className="dh-dove-mark dh-page-head__mark" aria-hidden="true" />
      <div className="dh-container dh-page-head__inner">
        {lead}
        <div className="dh-grid dh-page-head__grid">
          <h1 className={`dh-h1 dh-page-head__title ${children ? "dh-col-7" : "dh-col-8"}`}>{title}</h1>
          {children && <p className="dh-lead dh-page-head__sub dh-col-5">{children}</p>}
        </div>
      </div>
    </section>
  );
}
