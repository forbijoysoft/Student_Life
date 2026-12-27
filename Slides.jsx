import React, { useEffect, useState } from "react";
export default function Slides({ x }) {
  const [deck, D] = useState(null),
    [zoom, Z] = useState(100),
    [error, E] = useState("");
  useEffect(() => {
    let live = true;
    import("@web-ppt/core")
      .then(async (lib) => {
        const pres = await lib.parse(x.blob);
        if (!pres.slides.length) throw Error();
        if (live) D({ lib, pres });
      })
      .catch(
        () =>
          live &&
          E(
            "This presentation could not be previewed. Download the original to open in PowerPoint.",
          ),
      );
    return () => {
      live = false;
    };
  }, [x.blob]);
  return (
    <div className="slides">
      {deck && (
        <div className="controls">
          <span>{deck.pres.slides.length} slides</span>
          <button
            aria-label="Zoom out"
            disabled={zoom <= 75}
            onClick={() => Z(zoom - 25)}
          >
            −
          </button>
          <button onClick={() => Z(100)}>{zoom}%</button>
          <button
            aria-label="Zoom in"
            disabled={zoom >= 300}
            onClick={() => Z(zoom + 25)}
          >
            +
          </button>
        </div>
      )}
      <div className="stage" tabIndex={0} aria-label="Presentation">
        {deck ? (
          <div className="slideStack" style={{ width: zoom + "%" }}>
            {deck.pres.slides.map((_, index) => (
              <Slide key={index} deck={deck} index={index} />
            ))}
          </div>
        ) : (
          <p>{error || "Loading slides…"}</p>
        )}
      </div>
      {x.body && (
        <details>
          <summary>Extracted text</summary>
          <pre>{x.body}</pre>
        </details>
      )}
    </div>
  );
}

function Slide({ deck, index }) {
  const ref = React.useRef(null);
  const [image, U] = useState(""),
    [error, E] = useState("");
  useEffect(() => {
    let live = true,
      url;
    E("");
    U("");
    async function show() {
      const svg = await deck.lib.slideToSvgFile(
        deck.pres,
        deck.pres.slides[index],
      );
      if (!live) return;
      url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
      U(url);
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        show().catch(() => live && E("Could not render this slide."));
      },
      { root: ref.current.closest(".stage"), rootMargin: "900px 0px" },
    );
    observer.observe(ref.current);
    return () => {
      observer.disconnect();
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [deck, index]);
  return (
    <figure ref={ref}>
      <figcaption>Slide {index + 1}</figcaption>
      <div
        style={{ aspectRatio: deck.pres.width / deck.pres.height || 16 / 9 }}
      >
        {error ? (
          <p>{error}</p>
        ) : image ? (
          <img
            alt={"Slide " + (index + 1)}
            src={image}
            onError={() => E("Could not display this slide.")}
          />
        ) : (
          <p>Loading slides…</p>
        )}
      </div>
    </figure>
  );
}
