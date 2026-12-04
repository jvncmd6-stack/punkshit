(function(){
  if(window.__punkUIPolish)return;
  window.__punkUIPolish=true;

  // Keyboard support for interactive launcher widgets.
  document.addEventListener('keydown',e=>{
    if(e.key!=='Enter' && e.key!==' ')return;
    if(e.repeat)return;

    const target=e.target.closest?.(
      '#ph [role="button"][data-act]'
    );

    if(!target)return;
    if(target.matches('button,a,input'))return;

    e.preventDefault();
    target.click();
  });

  // Apply accessible labels to icon-only buttons.
  function enhance(root){
    if(!root?.querySelectorAll)return;

    root.querySelectorAll('button[title]').forEach(btn=>{
      if(!btn.hasAttribute('aria-label') &&
         !btn.textContent.trim()){
        btn.setAttribute('aria-label',btn.title);
      }
    });
  }

  const host=document.getElementById('ph');

  if(!host)return;

  enhance(host);

  const observer=new MutationObserver(records=>{
    for(const record of records){
      for(const node of record.addedNodes){
        if(node.nodeType!==1)continue;
        enhance(node);

        if(node.matches?.('button[title]') &&
           !node.hasAttribute('aria-label') &&
           !node.textContent.trim()){
          node.setAttribute('aria-label',node.title);
        }
      }
    }
  });

  observer.observe(host,{
    childList:true,
    subtree:true
  });
})();
