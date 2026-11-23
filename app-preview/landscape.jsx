import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Breadcrumb } from "@/components/landscape/Breadcrumb";
import { SectorIslandsMap } from "@/components/landscape/SectorIslandsMap";
import { SectorPanel } from "@/components/landscape/SectorPanel";
import { HiringChip, TrendChip } from "@/lib/industryChips";
import { SECTOR_ISLANDS } from "@/lib/sectorIslands";
import { industries, sectors } from "./catalog.json";

function readSelection() {
  const params = new URLSearchParams(location.search);
  return { sector: params.get("sector"), industry: params.get("industry") };
}

function LandscapeDemo() {
  const [selection, setSelection] = useState(readSelection);
  const [lastSector, setLastSector] = useState(selection.sector);
  const reducedMotion = useReducedMotion();
  const sector = sectors.find(({ slug }) => slug === selection.sector)
    ?? SECTOR_ISLANDS.find(({ slug }) => slug === selection.sector);
  const industry = industries.find(({ slug, sectorSlug }) => slug === selection.industry && sector?.slug === sectorSlug);
  const sectorIndustries = sector ? industries.filter(({ sectorSlug }) => sectorSlug === sector.slug) : [];

  useEffect(() => {
    function restoreSelection() {
      const next = readSelection();
      if (next.sector) setLastSector(next.sector);
      setSelection(next);
    }
    window.addEventListener("popstate", restoreSelection);
    return () => window.removeEventListener("popstate", restoreSelection);
  }, []);

  function navigate(next) {
    if (next.sector) setLastSector(next.sector);
    const url = new URL(location.href);
    for (const key of ["sector", "industry"]) {
      if (next[key]) url.searchParams.set(key, next[key]);
      else url.searchParams.delete(key);
    }
    history.pushState(null, "", url);
    setSelection(next);
    window.scrollTo(0, 0);
  }

  const breadcrumb = (
    <Breadcrumb
      sector={sector}
      industry={industry}
      onExplore={() => navigate({})}
      onSector={() => navigate({ sector: sector.slug })}
    />
  );

  return (
    <main id="main-content">
      <AnimatePresence mode="wait">
        <motion.div
          key={industry?.slug ?? sector?.slug ?? "map"}
          initial={false}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.2 }}
        >
          {industry ? (
            <article className="mx-auto max-w-4xl space-y-6 px-5 py-8 sm:px-8">
              {breadcrumb}
              <div className="space-y-4 rounded-lg border bg-card p-6 sm:p-8">
                <h1 className="text-2xl font-bold">{industry.name}</h1>
                <div className="flex flex-wrap gap-2">
                  <TrendChip trend={industry.growthTrend} />
                  <HiringChip volume={industry.hiringVolume} />
                </div>
                <p className="max-w-prose text-muted-foreground">{industry.summary || industry.description}</p>
                {industry.matchingRoleCount != null && (
                  <p className="text-sm">
                    {industry.currentRoleCount} current-skill connections · {industry.learningRoleCount} learning directions
                  </p>
                )}
                <a className="font-semibold text-primary-strong hover:underline" href="./#landscape-industry/final/desktop">
                  View the app’s industry detail screenshot
                </a>
              </div>
            </article>
          ) : sector ? (
            <SectorPanel
              sector={sector}
              industries={sectorIndustries}
              breadcrumb={breadcrumb}
              onSelectIndustry={(slug) => navigate({ sector: sector.slug, industry: slug })}
            />
          ) : (
            <SectorIslandsMap sectors={sectors} initialFocus={lastSector} onSelectSector={(slug) => navigate({ sector: slug })} />
          )}
        </motion.div>
      </AnimatePresence>
    </main>
  );
}

createRoot(document.getElementById("landscape")).render(<LandscapeDemo />);
