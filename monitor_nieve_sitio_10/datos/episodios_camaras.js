/* Episodios que se ven en las fotos de cada cámara, revisados foto a foto y cruzados con ERA5 y MODIS.
   tipo: rapido (la nieve nueva desaparece en 1 o 2 días), lento (dura varios días),
         no_vista (el reanálisis da nevada y la cámara casi no la ve), lluvia (lluvia en la cumbre).
   ini y fin son las fechas que conviene mirar; dias es cuánto duró la nieve nueva en la parte baja. */
window.EPISODIOS_CAMARAS = {
  udd: {
    2025: [
      {ini:'2025-06-12', fin:'2025-06-14', tipo:'rapido', dias:1,
       titulo:'Nevada del 12 de junio: el cordón de la derecha la pierde en un día',
       texto:'ERA5 da 41 mm en la cumbre con la isoterma cerca de 1.900 m. El 13 ambos cerros amanecen nevados hasta media ladera; el 14 el cordón de la derecha conserva solo la cresta y el Provincia vuelve a la parte alta. En la cumbre la máxima no pasó de -2,4 °C.'},
      {ini:'2025-06-16', fin:'2025-06-18', tipo:'rapido', dias:1,
       titulo:'Nevada del 16 de junio: la parte baja dura un día',
       texto:'32,5 mm con la isoterma cerca de 1.960 m. El 17 sigue nevado hasta media ladera; el 18, con cielo despejado y 25 % de humedad, el cordón de la derecha queda casi sin nieve y el Provincia en la parte alta.'},
      {ini:'2025-06-21', fin:'2025-06-23', tipo:'rapido', dias:1,
       titulo:'Nevada corta del 22 de junio: desaparece en un día con la cumbre bajo 0 °C',
       texto:'Nevó en la noche del 21 al 22 (14,8 mm, unos 10 cm, isoterma en 2.080 m). El 22 amanece despejado con neblina en el valle y la nieve fresca llega a media ladera del Provincia. El 23 vuelve a quedar solo la cresta, aunque la cumbre no pasó de -1,5 °C: se fue la franja baja, más tibia (unos 4 °C a 1.900 m), con aire muy seco (25 %) y sol todo el día. MODIS casi no lo registra: la línea de su celda pasa de 1.850 a 2.000 m.'},
      {ini:'2025-08-01', fin:'2025-08-05', tipo:'rapido', dias:1,
       titulo:'Tormenta del 1 y 2 de agosto: el cordón de la derecha la pierde en un día',
       texto:'32,7 y 7,9 mm con la isoterma entre 1.780 y 1.920 m. El 3 ambos cerros están nevados hasta media ladera; el 4 el cordón de la derecha conserva solo la cresta. El Provincia mantiene la media ladera hasta el 4 y el 5 vuelve a la parte alta.'},
      {ini:'2025-08-14', fin:'2025-08-16', tipo:'no_vista', dias:null,
       titulo:'15 de agosto: ERA5 da 23 mm de nieve y ni la cámara ni MODIS la ven',
       texto:'ERA5 calcula 22,9 mm (15,6 cm de nieve) en la cumbre el 15, con la isoterma en 2.070 m. El 16 la cámara ve apenas un polvoreo en la cresta del Provincia y MODIS solo mueve la línea de su celda de 2.650 a 2.500 m. No hay foto del 15. Sirve para medir cuánto se equivoca el reanálisis en este cerro.'},
      {ini:'2025-08-21', fin:'2025-08-28', tipo:'lento', dias:4,
       titulo:'Tormenta del 21 y 22 de agosto: nieve hasta el valle que dura días',
       texto:'40,8 y 30,8 mm con la isoterma bajando a 1.540 m. El 23 todo está nevado, incluso el lomaje del primer plano, y MODIS pone la línea de nieve en 1.050 m. El lomaje la pierde en menos de un día; el cordón de la derecha, en 4 días (el 27 ya no tiene); el Provincia vuelve a la cresta el 28. Es la nieve que más duró en la temporada.'},
      {ini:'2025-09-20', fin:'2025-09-25', tipo:'rapido', dias:1,
       titulo:'Nevada del 20 y 21 de septiembre: el cordón de la derecha la pierde en un día',
       texto:'28 y 23,8 mm con la isoterma entre 1.760 y 2.000 m. El 21 ambos cerros están nevados hasta media ladera; el 22 el cordón de la derecha ya no tiene nieve (radiación de 25,7 MJ/m², sol de primavera). El Provincia queda sin nieve el 25.'},
      {ini:'2025-09-26', fin:'2025-09-28', tipo:'rapido', dias:1,
       titulo:'Nevada del 26 de septiembre: desaparece toda en un día, también la cumbre',
       texto:'21,1 mm; al comienzo la isoterma llegó a 3.990 m y llovió en la cumbre (1,7 mm según la isoterma, 4 mm líquidos según ERA5), luego nevó. El 27 los dos cerros están nevados hasta media ladera; el 28 no queda nieve en ninguna parte, ni en la cumbre del fondo, con 9 °C de máxima en la cumbre y la isoterma en 3.900 m. Es el derretimiento más rápido de la temporada.'},
      {ini:'2025-10-04', fin:'2025-10-07', tipo:'lluvia', dias:1,
       titulo:'4 y 5 de octubre: lluvia en la cumbre y después nieve que dura un día',
       texto:'El 4 ERA5 da 16 mm, 11 de ellos líquidos en la cumbre, con la isoterma hasta 3.740 m, sobre terreno sin nieve. El 5 la isoterma baja a 1.800 m y caen 25,1 mm como nieve. El 6 en la tarde el cordón de la derecha ya no tiene nieve y el 7 tampoco el Provincia.'},
      {ini:'2025-11-06', fin:'2025-11-09', tipo:'rapido', dias:2,
       titulo:'Nevada del 6 de noviembre: dura dos días en el Provincia',
       texto:'28,7 mm con la isoterma en 2.080 m durante la precipitación. El 7 el Provincia tiene la parte alta nevada; el 8 solo la cresta y el 9 nada. El cordón de la derecha no llegó a mostrar nieve.'}
    ]
  }
};
