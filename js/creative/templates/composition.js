(function(){
  const {rect}=window.PunkCompositionHelpers;

  const renderers={
    ...window.PunkEditorialLayouts,
    ...window.PunkMemoryLayouts,
    friendship:window.PunkMemoryLayouts.together
  };

  function render(canvas,state){
    const catalog=window.PunkTemplateCatalog;
    const t=catalog.get(state.template);

    const [W,H]=catalog.formats[state.format]||
      catalog.formats.portrait;

    canvas.width=W;
    canvas.height=H;

    const ctx=canvas.getContext('2d');
    const s={...t,...state};

    rect(ctx,0,0,W,H,s.paper);

    renderers[t.id](ctx,W,H,s);
  }

  window.PunkTemplateComposition={render};
})();
