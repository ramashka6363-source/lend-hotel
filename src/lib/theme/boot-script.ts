import { THEME_STORAGE_KEY } from "./shared";

/**
 * Синхронный inline-скрипт для <head>: применяет тему до первой отрисовки,
 * чтобы не было вспышки неправильной темы. В принудительных режимах
 * не читает localStorage и оставляет серверную тему.
 */
export function buildThemeBootScript(): string {
  return `(function(){try{var r=document.documentElement;if(r.getAttribute("data-theme-mode")!=="AUTO"){return}var s=window.localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(s==="normal"||s==="new-year"){r.setAttribute("data-theme",s);return}var t="normal";if(r.getAttribute("data-theme-auto-kind")==="range"){var a=Date.parse(r.getAttribute("data-theme-range-start")||"");var b=Date.parse(r.getAttribute("data-theme-range-end")||"");var n=Date.now();if(!isNaN(a)&&!isNaN(b)&&a<b&&n>=a&&n<b){t="new-year"}}else{var z=r.getAttribute("data-theme-timezone")||"Europe/Moscow";try{var p={};new Intl.DateTimeFormat("en-US",{timeZone:z,month:"numeric",day:"numeric"}).formatToParts(new Date()).forEach(function(x){p[x.type]=x.value});var m=Number(p.month);var d=Number(p.day);if(m===12||(m===1&&d<15)){t="new-year"}}catch(e){}}r.setAttribute("data-theme",t)}catch(e){}})();`;
}
