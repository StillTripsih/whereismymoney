import {getLanguage} from '@/lib/i18n'
export function words(ru:string,en:string,uk:string,th:string){
 const language=getLanguage()
 return language==='ru'?ru:language==='uk'?uk:language==='th'?th:en
}
export function periods(id:string){
 switch(id){
 case 'today':return words('День','Day','День','วัน')
 case 'week':return words('7 дней','7 days','7 днів','7 วัน')
 case 'month':return words('30 дней','30 days','30 днів','30 วัน')
 case 'year':return words('365 дн.','365 days','365 дн.','365 วัน')
 default:return words('Всё','All','Усе','ทั้งหมด')
 }
}
