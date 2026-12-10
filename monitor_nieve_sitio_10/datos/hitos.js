/* Hitos clave por fecha. Se marcan en el calendario, en la línea de tiempo y en el resumen del día.
   Se editan a mano: d0 y d1 (inicio y fin, AAAA-MM-DD), tipo (ros, nevada, fusion, particulas, duda), titulo y texto.
   Las cifras salen de la cámara UDD, ERA5 (Open-Meteo), MODIS y la corrida V5.4 de 2025; ver BITACORA.md. */
window.HITOS = [
  {d0:'2025-06-12', d1:'2025-06-14', tipo:'nevada', titulo:'Primera gran nevada del período',
   texto:'V5 (ERA5-Land) registra 30 mm el 12 y 13 de junio. La cámara ve los dos cerros nevados hasta media ladera el 13; el 14 el cordón de la derecha conserva solo la cresta.'},
  {d0:'2025-06-22', d1:'2025-06-23', tipo:'nevada', titulo:'Nevada corta que desaparece en un día',
   texto:'Nieve fresca a media ladera del Provincia el 22 (ERA5 14,8 mm, isoterma 2.080 m); el 23 queda solo la cresta con la cumbre bajo 0 °C. V5 verifica nevada solo sobre 3.000 m (25 y 26 de junio).'},
  {d0:'2025-06-25', d1:'2025-06-25', tipo:'particulas', titulo:'Candidato a depósito de partículas sobre 5.000 m',
   texto:'V5, Sentinel-2, confianza media: visible bajo lo normal, más que el NIR, localizado y con la nieve retenida. Tres días después de la nevada del 22.'},
  {d0:'2025-07-04', d1:'2025-07-15', tipo:'fusion', titulo:'Fusión cálida de comienzos de julio',
   texto:'Episodio de fusión FM02 de V5 (MODIS y Sentinel-2). El 4 de julio ERA5 da isoterma de 4.387 m y hasta 7,3 °C en la cumbre del Provincia.'},
  {d0:'2025-08-12', d1:'2025-08-12', tipo:'particulas', titulo:'Candidato a depósito de partículas, 4.000 a 5.000 m',
   texto:'V5, Sentinel-2, confianza media. Se cierra con la nevada verificada del 17 de agosto.'},
  {d0:'2025-08-15', d1:'2025-08-17', tipo:'nevada', titulo:'Nevada solo en altura',
   texto:'ERA5 da 23 mm de nieve en el Provincia el 15, pero ni la cámara ni MODIS la ven ahí. ERA5-Land da 7,5 mm y V5 verifica nevada sobre 3.000 m el 17 (fracción con nieve +0,51 entre 3.000 y 4.000 m): nevó más arriba que el cerro.'},
  {d0:'2025-08-18', d1:'2025-08-22', tipo:'nevada', titulo:'Mayor tormenta del período',
   texto:'P10 de V5: 67 mm en cinco días. La nieve llega hasta el valle el 21 y dura 4 días en el cordón de la derecha y 6 en el Provincia. V5 verifica nevada en todas las bandas sobre 3.000 m el 24.'},
  {d0:'2025-09-26', d1:'2025-09-28', tipo:'ros', titulo:'Único candidato a lluvia sobre nieve de 2025',
   texto:'Landsat 28 de septiembre bajo 3.000 m: caída inmediata de NIR y SWIR después del evento del 26 (14 mm). La cámara muestra que la nieve del 26 ya no está el 28, y MODIS en el Provincia lo confirma: 26 % del cerro con nieve el 27 y 4 % el 28. Evidencia débil: 94 píxeles, Landsat sin máscara de nubes; entre 3.000 y 4.000 m el mismo día es nevada.'},
  {d0:'2025-10-04', d1:'2025-10-09', tipo:'duda', titulo:'Posible lluvia en la cumbre, por revisar',
   texto:'ERA5 da 11 mm líquidos en la cumbre del Provincia el 4 (la regla de la isoterma, 2,1 mm). V5: anomalía sin atribuir el 4, nevada solo entre 4.000 y 5.000 m el 6 y una banda con señal de lluvia sobre nieve el 9.'}
];
