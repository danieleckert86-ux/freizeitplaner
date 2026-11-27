import type {PoolId} from './swimming';
type PoolPhoto={src:string;alt:string;position:string;credit:string;sourceUrl:string};
const city='https://www.augsburg.de';
// Curated actual pool photographs, independent of opening-hours fetch/cache timestamps.
export const poolPhotos:Record<PoolId,PoolPhoto>={
 goeggingen:{src:city+'/fileadmin/_processed_/1/a/csm_plr_Hallenbad_G%C3%B6ggingen_220217_03-header_e6a2c6efc3.jpg',alt:'Schwimmbecken und Sprunganlage im Hallenbad Göggingen',position:'50% 62%',credit:'Ruth Plössel / Stadt Augsburg',sourceUrl:city+'/freizeit/baden/hallenbaeder/hallenbad-goeggingen'},
 spickel:{src:city+'/fileadmin/_processed_/8/a/csm_plr_Spickelbad_220217_03-teaser_d3a889528a.jpg',alt:'Blick über die Schwimmerbahnen im Spickelbad',position:'50% 65%',credit:'Ruth Plössel / Stadt Augsburg',sourceUrl:city+'/freizeit/baden/hallenbaeder/spickelbad'},
 stadtbad:{src:city+'/fileadmin/_processed_/f/c/csm_altes-stadtbad-02-zoom_010bc3522b.jpg',alt:'Historische Schwimmhalle des Alten Stadtbads mit Becken und Galerie',position:'50% 69%',credit:'Siegfried Kerpf / Stadt Augsburg',sourceUrl:city+'/freizeit/baden/hallenbaeder/altes-stadtbad'},
 familienbad:{src:city+'/fileadmin/_migrated/pics/familienbad-02-content.jpg',alt:'Übersicht der Becken und Wasserrutsche im Familienbad am Plärrer',position:'50% 56%',credit:'Siegfried Kerpf / Stadt Augsburg',sourceUrl:city+'/freizeit/baden/freibaeder/familienbad/'},
};
export const saunaPhoto:PoolPhoto={src:city+'/fileadmin/_processed_/9/a/csm_altes-stadtbad-01-teaser_01_1937eb4fdb.jpg',alt:'Schwimmhalle im Alten Stadtbad, in dem sich auch die Sauna befindet',position:'50% 60%',credit:'Siegfried Kerpf / Stadt Augsburg',sourceUrl:poolPhotos.stadtbad.sourceUrl};
