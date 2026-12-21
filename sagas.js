// Universos preparados a mano (orden cronológico de la historia).
// Cada línea: tipo (m = película, t = serie) | id de TMDB | título en España | fecha de estreno | carátula
// El orden de las líneas es el orden cronológico. El orden de estreno sale de las fechas.
// Para actualizar: añadir la entrega nueva en su sitio y cambiar «revisado».
const P = s => s.trim().split('\n').map(l => {
  const [t, id, title, date, poster] = l.trim().split('|');
  return { type: t === 'm' ? 'movie' : 'tv', id: +id, title, date, poster };
});

export const UNIVERSOS = [
  {
    key: 'u-mcu',
    name: 'Marvel (UCM)',
    revisado: '2026-12-21',
    note: 'Orden cronológico según la guía oficial de Marvel para Disney+ (películas y series de acción real de Marvel Studios). Las entregas más recientes van en una posición aproximada.',
    items: P(`
m|1771|Capitán América: El primer vengador|2011-07-22|/82ucHZ4ioVGiweT1XMl1mUZaodq.jpg
m|299537|Capitana Marvel|2019-03-06|/5SPa7dZ85p54xa7E9tHRmfKq5ce.jpg
m|1726|Iron Man|2008-04-30|/bFj7XRg5avQDvuvWaag3IttjEAw.jpg
m|10138|Iron Man 2|2010-04-28|/ayyJVOV5I4MGjti7nIHC3mVCagR.jpg
m|1724|El increíble Hulk|2008-06-12|/p4NYZXVtgKf6aiH65QzzkUVJcsd.jpg
m|10195|Thor|2011-04-27|/qFAVW4XJaxhj7PcpiUI5hhO9bOX.jpg
m|24428|Los Vengadores|2012-04-25|/a9mXeN9mSn5v4BFY7M01sQfeuDL.jpg
m|76338|Thor: el mundo oscuro|2013-10-30|/gPAmH41VpK5UPaNhAiNJePzrL8z.jpg
m|68721|Iron Man 3|2013-04-18|/ky38H2S7bWVl46OtAH5kJv6pYAw.jpg
m|100402|Capitán América: El Soldado de Invierno|2014-03-20|/6QBRnyvJHD7slOlX6aukvMwcEu.jpg
m|118340|Guardianes de la galaxia|2014-07-30|/lGR9yjcPctrIxNrnGBiXlEbM6nT.jpg
m|283995|Guardianes de la galaxia Vol. 2|2017-04-25|/kdg6Y06jfq9FV7qknWNcKLYtBJn.jpg
m|99861|Vengadores: La era de Ultrón|2015-04-22|/71wSx6MQm8EbMNDi3vVaD8nD9SL.jpg
m|102899|Ant-Man|2015-07-14|/zwuE28gSXlLFLgueqMe9b7xKy1f.jpg
m|271110|Capitán América: Civil War|2016-04-27|/jPPy7tCfglppQo6J9nGwU6UmJ8X.jpg
m|497698|Viuda Negra|2021-07-07|/oggEsESyLjVGD7jbIdBfa2hFUrx.jpg
m|284054|Black Panther|2018-02-13|/lAPzezdc5E6DFnttJwCWXZ9A9C6.jpg
m|315635|Spider-Man: Homecoming|2017-07-05|/bRl6C6FwzTndk0MBGZZ68nRFlw3.jpg
m|284052|Doctor Strange|2016-10-25|/wJEZI3PWyMW7qcW6n9jyCh7Cclf.jpg
m|284053|Thor: Ragnarok|2017-10-24|/pGtkLdk4rnF2A3Yz2BHiTgRwMU4.jpg
m|363088|Ant-Man y la Avispa|2018-07-04|/bvYI6i9lQ3bsup9PgnMF3YYr8ZR.jpg
m|299536|Vengadores: Infinity War|2018-04-25|/ksBQ4oHQDdJwND8H90ay8CbMihU.jpg
m|299534|Vengadores: Endgame|2019-04-24|/br6krBFpaYmCSglLBWRuhui7tPc.jpg
t|84958|Loki|2021-06-09|/mLNTzVTF6lREjMWYaCVrhdvnF3C.jpg
t|85271|Bruja Escarlata y Visión|2021-01-15|/j2VeSZ7tncd2p8z1CeMnxbxK76b.jpg
t|213375|VisionQuest|2026-10-13|/oi9AqvVPEIjuQW3YmoFquoQKllj.jpg
m|566525|Shang-Chi y la leyenda de los Diez Anillos|2021-09-01|/lE8Pet7FMzOFUBMToH7l7g1XAny.jpg
t|88396|Falcon y el Soldado de Invierno|2021-03-19|/kW3vNNeeIDkZ2xoRyWmNkeOK6f1.jpg
m|429617|Spider-Man: Lejos de Casa|2019-06-28|/vcNJAiJCD1VVpyVgjwlHXUM5sIy.jpg
m|524434|Eternals|2021-11-03|/wPZ5n5LlzFFdO5lFJbi2qmaE6w7.jpg
m|634649|Spider-Man: No Way Home|2021-12-15|/accAPImdjUwgNgocDNWXCGFEcvL.jpg
m|453395|Doctor Strange en el multiverso de la locura|2022-05-04|/1w3MlLZPqr2Pm5loQ9h2gJwenMr.jpg
t|88329|Ojo de Halcón|2021-11-24|/3ZcJetFxd8fwJ1I5xsLHCMTAKQo.jpg
t|92749|Caballero Luna|2022-03-30|/5AHnvXfW0mtsm047OP54n4pnV0R.jpg
m|505642|Black Panther: Wakanda Forever|2022-11-09|/mYpT2R7639KvKZ668uoQGS2QNFp.jpg
t|122226|Echo|2024-01-09|/1RFLMSnFng8G23zZ1G5Q6lFVRfY.jpg
t|92783|She-Hulk: abogada Hulka|2022-08-18|/4ie82rXFa1rAJ9qTWoCvlljglLJ.jpg
t|92782|Ms. Marvel|2022-06-08|/3KzoEdclGwXQH2t2oYZZlw46TvW.jpg
m|616037|Thor: Love and Thunder|2022-07-06|/z9ajF6E39Hg2pXUofmUYgZHvdX.jpg
t|114471|Ironheart|2025-06-24|/dOh6MJpdlQhYpLBhzhNQeYGKTZ5.jpg
m|640146|Ant-Man y la Avispa: Quantumanía|2023-02-15|/lKHy0ntGPdQeFwvNq8gK1D0anEr.jpg
m|447365|Guardianes de la Galaxia: Volumen 3|2023-05-03|/6GkKzdNosVAL7UGgwTtCHSxLQ67.jpg
t|114472|Invasión secreta|2023-06-21|/jXLhr96JH5DG6TBM8rx8subMpnE.jpg
m|609681|The Marvels|2023-11-08|/vpuuFM032yiX8tox4L84Wl9MGjG.jpg
m|533535|Deadpool y Lobezno|2024-07-24|/9TFSqghEHrlBMRR63yTx80Orxva.jpg
t|138501|Agatha, ¿quién si no?|2024-09-18|/nbkbguUUNWQZygVJKjODyELBQk9.jpg
t|202555|Daredevil: Born Again|2025-03-04|/zNH50kOA5Zm5QSFqeIu3hJGuNdO.jpg
m|822119|Capitán América: Brave New World|2025-02-12|/9Tu99GrAAQlqP73CpKRl5H2azjq.jpg
m|986056|Thunderbolts*|2025-04-30|/yDWU8YyFkPnlVY627QXPvct8bz9.jpg
m|617126|Los Cuatro Fantásticos: Primeros pasos|2025-07-23|/ckfiXWGEMWrUP53cc6QyHijLlhl.jpg
t|198178|Wonder Man|2026-01-27|/2XSHwBHIvIDPpbcH4ntQIItlThG.jpg
m|969681|Spider-Man: Brand New Day|2026-07-29|/tluwRNA7k0XfTtDkdLYKX1KOSCJ.jpg
m|1003596|Vengadores: Doomsday|2026-12-15|/7bQczUMnjz8iwxNP9YrmLkfI8od.jpg
`)
  },
  {
    key: 'u-sw',
    name: 'Star Wars',
    revisado: '2026-12-21',
    note: 'Orden cronológico según la guía oficial de StarWars.com (películas y series principales). El «orden Machete» es una forma popular de ver los episodios por primera vez: IV, V, II, III, VI y luego VII, VIII, IX.',
    machete: [11, 1891, 1894, 1895, 1892, 140607, 181808, 181812],
    items: P(`
t|114479|The Acolyte|2024-06-04|/81eKdZolgH7z45oDJEsoCeJPYcG.jpg
m|1893|La guerra de las galaxias. Episodio I: La amenaza fantasma|1999-05-19|/4rjatbWmGGmu0DZs6WNpXaUWqWN.jpg
m|1894|La guerra de las galaxias. Episodio II: El ataque de los clones|2002-05-15|/pwwBIUqVSWrCBuUAvbaNdf7VajF.jpg
m|12180|Star Wars: Clone Wars|2008-08-05|/4RUVVMtmJvNPg74njR6mXaabBoY.jpg
t|4194|Star Wars: The Clone Wars|2008-10-03|/jDvuF2hbDitSSVRsOpLX9opwXBO.jpg
m|1895|La guerra de las galaxias. Episodio III: La venganza de los Sith|2005-05-17|/5dj0ERxM8NxoiWBdlY6TT9PJmKi.jpg
t|105971|Star Wars: La remesa mala|2021-05-04|/9Gj3Xw9PQLI5kUwFGISegiVVjoi.jpg
m|348350|Han Solo: Una historia de Star Wars|2018-05-15|/zBKHsO4kCIZOT8hRlGagKDL8sSF.jpg
t|92830|Obi-Wan Kenobi|2022-05-26|/mVHpVzGwhB9NBpyS5j6qJsME7lo.jpg
t|83867|Andor|2022-09-21|/e3cWQzBxHK803AbZGjp1feQFgyS.jpg
t|60554|Star Wars Rebels|2014-10-13|/y9YbU2SfQkdeTB64EYa9ePW2tWd.jpg
m|330459|Rogue One: Una historia de Star Wars|2016-12-14|/mAqgFQxaBaLkcQBRQf9YnAz9sNQ.jpg
m|11|La guerra de las galaxias|1977-05-25|/4hOUzmButYUeON0prG3RpbqS7ag.jpg
m|1891|El imperio contraataca|1980-05-20|/eU7KcNAOeZj9PBIcGUMSsuJz8qj.jpg
m|1892|El retorno del Jedi|1983-05-25|/rKMmXzdm7eRgmlwYo7iq3klT7wJ.jpg
t|82856|The Mandalorian|2019-11-12|/iLg3DzrwCDsHNovNaWx5JnQAsiV.jpg
t|115036|El libro de Boba Fett|2021-12-29|/4bffB2YV4UxNfEifp4HxdhfJulK.jpg
t|114461|Ahsoka|2023-08-22|/yTvWa3syCJSyDrVelsBThUxrpSN.jpg
t|202879|Star Wars: Tripulación perdida|2024-12-02|/c2P7KSb4I2tY6uNX9eXXwo5hm46.jpg
m|1228710|The Mandalorian and Grogu|2026-05-20|/sWitU9IjgFwf6y1OrI0zUaL3GNa.jpg
m|140607|Star Wars: El despertar de la fuerza|2015-12-15|/vI86GLIkT5pP3ZfNs2EvmTrBLBm.jpg
m|181808|Star Wars: Los últimos Jedi|2017-12-13|/7SNzh1fY3YJ8Y8MX93pZF5cJHaH.jpg
m|181812|Star Wars: El ascenso de Skywalker|2019-12-18|/oeQxq6If4DcW6ADIYCF9SQwKov.jpg
`)
  }
];
