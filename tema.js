/* tema antes da pintura: sem flash dark->light ao reabrir */
try{var t=localStorage.getItem('nexus.tema');
if(t==='light'||(!t&&matchMedia('(prefers-color-scheme: light)').matches))document.documentElement.classList.add('light')}catch(e){}
