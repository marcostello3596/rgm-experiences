/* RGM Experiences — ficha de cada departamento (/propiedades/<slug>/).
 * Una entrada por `slug` de js/data.js. Textos en { es, en, pt }.
 * - gallery: fotos de la grilla (la primera es la grande; la última se usa como foto ancha).
 * - beds: camas (número, o { es, en, pt } para algo como "1 + sillón").
 * - title/intro: titular y bajada de la sección "El departamento".
 * - overview: bloques de la pestaña Descripción.
 * - amenities: ids de RGM_AMENITIES (abajo), agrupados.
 * - location: texto, búsqueda para el mapa y tiempos de viaje (ids de RGM_PLACES).
 */

window.RGM_AMENITIES = {
  wifi:      { es: 'Wi-Fi de alta velocidad', en: 'High-speed Wi-Fi', pt: 'Wi-Fi de alta velocidade' },
  ac:        { es: 'Aire acondicionado', en: 'Air conditioning', pt: 'Ar-condicionado' },
  heating:   { es: 'Calefacción', en: 'Heating', pt: 'Aquecimento' },
  kitchen:   { es: 'Cocina equipada', en: 'Equipped kitchen', pt: 'Cozinha equipada' },
  coffee:    { es: 'Cafetera', en: 'Coffee maker', pt: 'Cafeteira' },
  washer:    { es: 'Lavarropas', en: 'Washing machine', pt: 'Máquina de lavar' },
  tv:        { es: 'Smart TV', en: 'Smart TV', pt: 'Smart TV' },
  desk:      { es: 'Escritorio de trabajo', en: 'Workspace', pt: 'Mesa de trabalho' },
  linens:    { es: 'Ropa de cama y toallas', en: 'Bed linen & towels', pt: 'Roupa de cama e toalhas' },
  hairdryer: { es: 'Secador de pelo', en: 'Hair dryer', pt: 'Secador de cabelo' },
  balcony:   { es: 'Balcón', en: 'Balcony', pt: 'Varanda' },
  terrace:   { es: 'Terraza', en: 'Terrace', pt: 'Terraço' },
  patio:     { es: 'Patio', en: 'Patio', pt: 'Pátio' },
  garden:    { es: 'Jardín', en: 'Garden', pt: 'Jardim' },
  pool:      { es: 'Pileta', en: 'Swimming pool', pt: 'Piscina' },
  grill:     { es: 'Parrilla', en: 'Barbecue grill', pt: 'Churrasqueira' },
  view:      { es: 'Vista a la cordillera', en: 'Andes view', pt: 'Vista para a cordilheira' },
  parking:   { es: 'Cochera', en: 'Parking', pt: 'Garagem' },
  elevator:  { es: 'Ascensor', en: 'Elevator', pt: 'Elevador' },
  selfcheck: { es: 'Check-in autónomo', en: 'Self check-in', pt: 'Check-in autônomo' },
  crib:      { es: 'Cuna a pedido', en: 'Crib on request', pt: 'Berço sob pedido' },
  pets:      { es: 'Se aceptan mascotas', en: 'Pets allowed', pt: 'Aceita pets' },
  concierge: { es: 'Asistencia por WhatsApp', en: 'WhatsApp assistance', pt: 'Atendimento por WhatsApp' },
  transfer:  { es: 'Traslado al aeropuerto (opcional)', en: 'Airport transfer (optional)', pt: 'Traslado ao aeroporto (opcional)' },
  tours:     { es: 'Reserva de tours y bodegas', en: 'Tour & winery bookings', pt: 'Reserva de passeios e vinícolas' },
  fan:       { es: 'Ventiladores de techo', en: 'Ceiling fans', pt: 'Ventiladores de teto' },
  fireplace: { es: 'Hogar a leña', en: 'Wood fireplace', pt: 'Lareira a lenha' },
  quincho:   { es: 'Quincho', en: 'Thatched gazebo', pt: 'Quiosque' },
  firepit:   { es: 'Fogón', en: 'Fire pit', pt: 'Fogueira' },
  mountain:  { es: 'Vista a la montaña', en: 'Mountain view', pt: 'Vista para a montanha' },
  cityview:  { es: 'Vista a la ciudad', en: 'City view', pt: 'Vista da cidade' },
  onsiteparking: { es: 'Estacionamiento en el predio', en: 'On-site parking', pt: 'Estacionamento no terreno' }
};

window.RGM_AMENITY_GROUPS = {
  indoor:  { es: 'Interior', en: 'Indoor', pt: 'Interior' },
  outdoor: { es: 'Exterior', en: 'Outdoor', pt: 'Exterior' },
  extras:  { es: 'Servicios', en: 'Services', pt: 'Serviços' }
};

window.RGM_PLACES = {
  airport:   { es: 'Aeropuerto El Plumerillo', en: 'El Plumerillo Airport', pt: 'Aeroporto El Plumerillo' },
  plaza:     { es: 'Plaza Independencia', en: 'Plaza Independencia', pt: 'Plaza Independencia' },
  aristides: { es: 'Calle Arístides Villanueva', en: 'Arístides Villanueva street', pt: 'Rua Arístides Villanueva' },
  park:      { es: 'Parque General San Martín', en: 'General San Martín Park', pt: 'Parque General San Martín' },
  lujan:     { es: 'Bodegas de Luján de Cuyo', en: 'Luján de Cuyo wineries', pt: 'Vinícolas de Luján de Cuyo' },
  chacras:   { es: 'Plaza de Chacras de Coria', en: 'Chacras de Coria square', pt: 'Praça de Chacras de Coria' },
  palmares:  { es: 'Palmares Open Mall', en: 'Palmares Open Mall', pt: 'Palmares Open Mall' },
  uco:       { es: 'Valle de Uco', en: 'Uco Valley', pt: 'Vale de Uco' },
  potrerillos: { es: 'Dique Potrerillos', en: 'Potrerillos dam', pt: 'Represa de Potrerillos' },
  peatonal:  { es: 'Peatonal Sarmiento', en: 'Sarmiento pedestrian street', pt: 'Calçadão Sarmiento' },
  sanmartin: { es: 'Av. San Martín', en: 'Av. San Martín', pt: 'Av. San Martín' },
  cacheuta:  { es: 'Termas de Cacheuta', en: 'Cacheuta hot springs', pt: 'Termas de Cacheuta' },
  uspallata: { es: 'Uspallata', en: 'Uspallata', pt: 'Uspallata' },
  city:      { es: 'Ciudad de Mendoza', en: 'Mendoza city', pt: 'Cidade de Mendoza' }
};

// Galería de fotos numeradas: img/apts/<slug>/01.jpg, 02.jpg…
function rgmGal(slug, n) { var a = []; for (var i = 1; i <= n; i++) a.push('img/apts/' + slug + '/' + (i < 10 ? '0' : '') + i + '.jpg'); return a; }


window.RGM_DETAILS = {
  'mitre-i': {
    beds: 3,
    // primero la pileta del edificio (lo más buscado), después el departamento
    gallery: ['pileta-1', '01', 'pileta-3', '04', '07', '02', '03', '05', '06', 'pileta-2', '08', '09', '10', '11', '12', '13', '14', '15'].map(function (f) { return 'img/apts/mitre-i/' + f + '.jpg'; }),
    title: { es: 'Con pileta, <em>a pasos de la plaza.</em>', en: 'With a pool, <em>steps from the plaza.</em>', pt: 'Com piscina, <em>a passos da praça.</em>' },
    intro: { es: 'Un departamento grande en el edificio Millennium, con pileta en la terraza del edificio, a pocas cuadras de Plaza Independencia. Living con sillones, comedor para seis, dos dormitorios y un baño: ideal para familias o grupos chicos que quieren recorrer el centro a pie.', en: 'A large apartment in the Millennium building, with a pool on the building’s terrace, a few blocks from Plaza Independencia. Lounge with armchairs, dining for six, two bedrooms and one bathroom: ideal for families or small groups who want to explore downtown on foot.', pt: 'Um apartamento grande no prédio Millennium, com piscina no terraço do prédio, a poucas quadras da Plaza Independencia. Sala com poltronas, jantar para seis, dois quartos e um banheiro: ideal para famílias ou grupos pequenos que querem conhecer o centro a pé.' },
    overview: [
      { t: { es: 'La pileta', en: 'The pool', pt: 'A piscina' }, p: { es: 'El edificio tiene pileta descubierta en la terraza, con reposeras, mesas y un sector con sombra.', en: 'The building has an outdoor pool on its terrace, with sun loungers, tables and a shaded area.', pt: 'O prédio tem piscina descoberta no terraço, com espreguiçadeiras, mesas e uma área com sombra.' } },
      { t: { es: 'El living', en: 'The living room', pt: 'A sala' }, p: { es: 'Piso de madera, sillones, TV y una mesa de vidrio para seis junto a los ventanales. Aire acondicionado y calefacción por radiadores.', en: 'Wooden floors, armchairs, a TV and a glass table for six by the windows. Air conditioning and radiator heating.', pt: 'Piso de madeira, poltronas, TV e uma mesa de vidro para seis junto às janelas. Ar-condicionado e aquecimento por radiadores.' } },
      { t: { es: 'Los dormitorios', en: 'The bedrooms', pt: 'Os quartos' }, p: { es: 'Dos dormitorios con placares: uno con cama matrimonial y otro con dos camas individuales, con ropa de cama y toallas incluidas.', en: 'Two bedrooms with wardrobes: one with a double bed and one with two single beds, bed linen and towels included.', pt: 'Dois quartos com armários: um com cama de casal e outro com duas camas de solteiro, roupa de cama e toalhas incluídas.' } },
      { t: { es: 'La cocina', en: 'The kitchen', pt: 'A cozinha' }, p: { es: 'Cocina separada con horno, anafe, microondas y mesada de granito, con todo lo necesario para cocinar durante la estadía.', en: 'Separate kitchen with oven, cooktop, microwave and granite counters, with everything you need to cook during your stay.', pt: 'Cozinha separada com forno, cooktop, micro-ondas e bancada de granito, com tudo para cozinhar durante a estadia.' } }
    ],
    amenities: { indoor: ['wifi', 'ac', 'heating', 'kitchen', 'tv', 'linens'], outdoor: ['pool', 'terrace', 'elevator'], extras: ['concierge', 'transfer', 'tours'] },
    location: { text: { es: 'Sobre Av. Mitre, en pleno centro: Plaza Independencia, la peatonal Sarmiento y la Calle Arístides Villanueva se recorren a pie.', en: 'On Av. Mitre, right downtown: Plaza Independencia, Sarmiento pedestrian street and Arístides Villanueva are all walkable.', pt: 'Na Av. Mitre, no centro: a Plaza Independencia, o calçadão Sarmiento e a Arístides Villanueva ficam a pé.' }, times: [['plaza', 5], ['peatonal', 7], ['aristides', 15], ['park', 8], ['airport', 20], ['lujan', 30]] }
  },
  'casa-potrerillos': {
    beds: 8,
    gallery: rgmGal('casa-potrerillos', 18),
    title: { es: 'Una casa de piedra <em>entre montañas.</em>', en: 'A stone house <em>among the mountains.</em>', pt: 'Uma casa de pedra <em>entre montanhas.</em>' },
    intro: { es: 'Una casa de montaña en Potrerillos, con un parque grande, pileta, parrilla, quincho y fogón. Adentro, living con hogar a leña, comedor vidriado con vista a los cerros y lugar para grupos grandes.', en: 'A mountain house in Potrerillos with a large garden, pool, grill, thatched gazebo and fire pit. Inside, a living room with a wood fireplace, a glassed-in dining room facing the hills and room for big groups.', pt: 'Uma casa na montanha em Potrerillos, com um grande jardim, piscina, churrasqueira, quiosque e fogueira. Dentro, sala com lareira a lenha, sala de jantar envidraçada com vista para os morros e espaço para grupos grandes.' },
    overview: [
      { t: { es: 'Afuera', en: 'Outdoors', pt: 'Lá fora' }, p: { es: 'Parque con árboles, pileta con vista a la montaña, parrilla de ladrillo, quincho de paja con mesa y un fogón para las noches frescas.', en: 'A tree-filled garden, a pool with mountain views, a brick grill, a thatched gazebo with a table and a fire pit for cool nights.', pt: 'Jardim com árvores, piscina com vista para a montanha, churrasqueira de tijolo, quiosque de palha com mesa e uma fogueira para as noites frescas.' } },
      { t: { es: 'Adentro', en: 'Indoors', pt: 'Lá dentro' }, p: { es: 'Muros de piedra, techos de madera y un living con hogar a leña. El comedor vidriado tiene mesa para seis y vista a los cerros; la cocina está equipada.', en: 'Stone walls, timber ceilings and a living room with a wood fireplace. The glassed-in dining room seats six and looks out to the hills; the kitchen is fully equipped.', pt: 'Paredes de pedra, tetos de madeira e uma sala com lareira a lenha. A sala de jantar envidraçada tem mesa para seis e vista para os morros; a cozinha é equipada.' } },
      { t: { es: 'Para dormir', en: 'Sleeping', pt: 'Para dormir' }, p: { es: 'Tres dormitorios: uno con cama matrimonial y dos con cuchetas, pensados para familias y grupos de amigos. Dos baños.', en: 'Three bedrooms: one with a double bed and two with bunk beds, made for families and groups of friends. Two bathrooms.', pt: 'Três quartos: um com cama de casal e dois com beliches, pensados para famílias e grupos de amigos. Dois banheiros.' } }
    ],
    amenities: { indoor: ['fireplace', 'kitchen', 'tv', 'linens'], outdoor: ['pool', 'grill', 'quincho', 'firepit', 'garden', 'mountain', 'onsiteparking'], extras: ['concierge', 'tours'] },
    location: { text: { es: 'En Las Carditas, Potrerillos, al pie de la cordillera: a minutos del dique Potrerillos y de las Termas de Cacheuta, y a poco más de una hora de la ciudad de Mendoza.', en: 'In Las Carditas, Potrerillos, at the foot of the Andes: minutes from the Potrerillos dam and Cacheuta hot springs, and just over an hour from Mendoza city.', pt: 'Em Las Carditas, Potrerillos, ao pé da cordilheira: a minutos da represa de Potrerillos e das Termas de Cacheuta, e a pouco mais de uma hora da cidade de Mendoza.' }, times: [['potrerillos', 15], ['cacheuta', 25], ['uspallata', 55], ['city', 70], ['airport', 80]] }
  },
  'amigorena': {
    beds: 4,
    gallery: rgmGal('amigorena', 16),
    title: { es: 'Tres dormitorios <em>en pleno centro.</em>', en: 'Three bedrooms <em>right downtown.</em>', pt: 'Três quartos <em>no centro.</em>' },
    intro: { es: 'Un departamento amplio a metros de Av. San Martín, con living-comedor luminoso, tres dormitorios y cocina completa. Cafés, comercios y la peatonal Sarmiento a pocas cuadras.', en: 'A spacious apartment steps from Av. San Martín, with a bright living-dining room, three bedrooms and a full kitchen. Cafés, shops and Sarmiento pedestrian street a few blocks away.', pt: 'Um apartamento amplo a metros da Av. San Martín, com sala de estar e jantar iluminada, três quartos e cozinha completa. Cafés, lojas e o calçadão Sarmiento a poucas quadras.' },
    overview: [
      { t: { es: 'El living', en: 'The living room', pt: 'A sala' }, p: { es: 'Ventanal a la calle, sillón amplio, Smart TV y mesa para seis. Aire acondicionado y calefacción.', en: 'A large street-facing window, a big sofa, a Smart TV and a table for six. Air conditioning and heating.', pt: 'Janela ampla para a rua, sofá grande, Smart TV e mesa para seis. Ar-condicionado e aquecimento.' } },
      { t: { es: 'Los dormitorios', en: 'The bedrooms', pt: 'Os quartos' }, p: { es: 'Dos dormitorios con cama matrimonial y uno con dos camas individuales. Ropa de cama y toallas incluidas.', en: 'Two bedrooms with a double bed and one with two single beds. Bed linen and towels included.', pt: 'Dois quartos com cama de casal e um com duas camas de solteiro. Roupa de cama e toalhas incluídas.' } },
      { t: { es: 'La cocina', en: 'The kitchen', pt: 'A cozinha' }, p: { es: 'Cocina completa con horno, heladera, microondas, pava eléctrica y tostadora.', en: 'Full kitchen with oven, fridge, microwave, electric kettle and toaster.', pt: 'Cozinha completa com forno, geladeira, micro-ondas, chaleira elétrica e torradeira.' } }
    ],
    amenities: { indoor: ['wifi', 'ac', 'heating', 'kitchen', 'tv', 'linens'], outdoor: [], extras: ['concierge', 'transfer', 'tours'] },
    location: { text: { es: 'En el microcentro, a metros de Av. San Martín: cafés con mesas en la vereda, comercios y la peatonal Sarmiento a pocas cuadras.', en: 'In the city centre, steps from Av. San Martín: sidewalk cafés, shops and Sarmiento pedestrian street a few blocks away.', pt: 'No centro, a metros da Av. San Martín: cafés com mesas na calçada, lojas e o calçadão Sarmiento a poucas quadras.' }, times: [['sanmartin', 1], ['peatonal', 5], ['plaza', 8], ['aristides', 20], ['airport', 20], ['lujan', 30]] }
  },
  'espana-i': {
    beds: 4,
    gallery: rgmGal('espana-i', 10),
    title: { es: 'Un balcón entre árboles, <em>junto a la peatonal.</em>', en: 'A leafy balcony, <em>next to the pedestrian street.</em>', pt: 'Uma varanda entre árvores, <em>junto ao calçadão.</em>' },
    intro: { es: 'Sobre calle España, a metros de la peatonal Sarmiento. Living-comedor con salida a un balcón entre los árboles, tres dormitorios, dos baños y cocina completa: el centro de Mendoza a la puerta.', en: 'On España street, steps from Sarmiento pedestrian street. A living-dining room opening onto a balcony among the trees, three bedrooms, two bathrooms and a full kitchen: downtown Mendoza on your doorstep.', pt: 'Na rua España, a metros do calçadão Sarmiento. Sala de estar e jantar com saída para uma varanda entre as árvores, três quartos, dois banheiros e cozinha completa: o centro de Mendoza na porta.' },
    overview: [
      { t: { es: 'El living y el balcón', en: 'Living room and balcony', pt: 'Sala e varanda' }, p: { es: 'Mesa para seis, sillón, TV y rincón de trabajo. El ventanal se abre a un balcón con mesa y sillas bajo los árboles de la calle.', en: 'A table for six, a sofa, a TV and a work corner. The glass door opens onto a balcony with a table and chairs under the street trees.', pt: 'Mesa para seis, sofá, TV e canto de trabalho. A porta de vidro abre para uma varanda com mesa e cadeiras sob as árvores da rua.' } },
      { t: { es: 'Los dormitorios', en: 'The bedrooms', pt: 'Os quartos' }, p: { es: 'Tres dormitorios con cuatro camas en total, entre ellas una cama carrito, y ventilador de techo. Hasta seis huéspedes, con ropa de cama y toallas incluidas.', en: 'Three bedrooms with four beds in total, including a trundle bed, and ceiling fans. Up to six guests, bed linen and towels included.', pt: 'Três quartos com quatro camas no total, entre elas uma bicama, e ventilador de teto. Até seis hóspedes, roupa de cama e toalhas incluídas.' } },
      { t: { es: 'La cocina', en: 'The kitchen', pt: 'A cozinha' }, p: { es: 'Cocina completa con horno, anafe, heladera, microondas y pava eléctrica.', en: 'Full kitchen with oven, cooktop, fridge, microwave and electric kettle.', pt: 'Cozinha completa com forno, cooktop, geladeira, micro-ondas e chaleira elétrica.' } }
    ],
    amenities: { indoor: ['wifi', 'ac', 'fan', 'kitchen', 'tv', 'desk', 'linens'], outdoor: ['balcony'], extras: ['concierge', 'transfer', 'tours'] },
    location: { text: { es: 'En el corazón del centro, junto a la peatonal Sarmiento y a tres cuadras de Plaza Independencia: restaurantes, cafés y comercios a pie.', en: 'In the heart of downtown, next to Sarmiento pedestrian street and three blocks from Plaza Independencia: restaurants, cafés and shops on foot.', pt: 'No coração do centro, junto ao calçadão Sarmiento e a três quadras da Plaza Independencia: restaurantes, cafés e lojas a pé.' }, times: [['peatonal', 1], ['plaza', 5], ['aristides', 15], ['park', 10], ['airport', 20], ['lujan', 30]] }
  },
  'espana-ii': {
    beds: 2,
    gallery: rgmGal('espana-ii', 12),
    title: { es: 'Luminoso, cálido <em>y a pasos de todo.</em>', en: 'Bright, warm <em>and steps from everything.</em>', pt: 'Iluminado, acolhedor <em>e a passos de tudo.</em>' },
    intro: { es: 'Un departamento de dos dormitorios sobre calle España, a metros de la peatonal Sarmiento. Living con sillón y piso de parquet, comedor para cuatro con salida a un balcón, cocina completa, baño con bañera y toilette.', en: 'A two-bedroom apartment on España street, steps from Sarmiento pedestrian street. A living room with sofa and parquet floors, dining for four opening onto a balcony, a full kitchen, a bathroom with tub and a guest toilet.', pt: 'Um apartamento de dois quartos na rua España, a metros do calçadão Sarmiento. Sala com sofá e piso de parquet, mesa para quatro com saída para uma varanda, cozinha completa, banheiro com banheira e lavabo.' },
    overview: [
      { t: { es: 'Living y comedor', en: 'Living and dining', pt: 'Sala de estar e jantar' }, p: { es: 'Sillón amplio, TV, mesa para cuatro y aparador. El ventanal del comedor da a un balcón y tiene aire acondicionado y calefactor.', en: 'A large sofa, a TV, a table for four and a sideboard. The dining room window opens onto a balcony, with air conditioning and a gas heater.', pt: 'Sofá amplo, TV, mesa para quatro e aparador. A janela da sala de jantar dá para uma varanda, com ar-condicionado e aquecedor.' } },
      { t: { es: 'Los dormitorios', en: 'The bedrooms', pt: 'Os quartos' }, p: { es: 'Dormitorio principal con cama matrimonial, aire acondicionado, TV y placard. Un segundo dormitorio con cama individual y escritorio, ideal para trabajar.', en: 'Main bedroom with a double bed, air conditioning, TV and wardrobe. A second bedroom with a single bed and a desk, perfect for working.', pt: 'Quarto principal com cama de casal, ar-condicionado, TV e armário. Um segundo quarto com cama de solteiro e escrivaninha, ideal para trabalhar.' } },
      { t: { es: 'Cocina y baños', en: 'Kitchen and bathrooms', pt: 'Cozinha e banheiros' }, p: { es: 'Cocina completa con horno, anafe, campana, heladera, microondas y pava eléctrica. Baño con bañera y un toilette aparte.', en: 'Full kitchen with oven, cooktop, extractor hood, fridge, microwave and electric kettle. A bathroom with tub plus a separate guest toilet.', pt: 'Cozinha completa com forno, cooktop, coifa, geladeira, micro-ondas e chaleira elétrica. Banheiro com banheira e lavabo separado.' } }
    ],
    amenities: { indoor: ['wifi', 'ac', 'heating', 'kitchen', 'tv', 'desk', 'linens'], outdoor: ['balcony'], extras: ['concierge', 'transfer', 'tours'] },
    location: { text: { es: 'Sobre calle España, en pleno centro: la peatonal Sarmiento a metros y Plaza Independencia a pocas cuadras, con cafés, restaurantes y comercios a pie.', en: 'On España street, right downtown: Sarmiento pedestrian street steps away and Plaza Independencia a few blocks off, with cafés, restaurants and shops on foot.', pt: 'Na rua España, no centro: o calçadão Sarmiento a metros e a Plaza Independencia a poucas quadras, com cafés, restaurantes e lojas a pé.' }, times: [['peatonal', 1], ['plaza', 5], ['park', 10], ['aristides', 15], ['airport', 20], ['lujan', 30]] }
  },
  // Belgrano 487: dos departamentos enfrentados en el mismo edificio (depto 6 = Belgrano I, depto 5 = Belgrano II)
  'belgrano-i': {
    beds: 1,
    gallery: rgmGal('belgrano-i', 5),
    title: { es: 'Para dos, <em>cerca del Parque.</em>', en: 'For two, <em>close to the Park.</em>', pt: 'Para dois, <em>perto do Parque.</em>' },
    intro: { es: 'Un departamento de un dormitorio sobre calle Belgrano, con cama matrimonial, comedor con mesa de vidrio y cocina completa. La Calle Arístides Villanueva y el Parque General San Martín quedan a pocas cuadras.', en: 'A one-bedroom apartment on Belgrano street, with a double bed, a dining area with a glass table and a full kitchen. Arístides Villanueva and General San Martín Park are a few blocks away.', pt: 'Um apartamento de um quarto na rua Belgrano, com cama de casal, mesa de jantar de vidro e cozinha completa. A Arístides Villanueva e o Parque General San Martín ficam a poucas quadras.' },
    overview: [
      { t: { es: 'El espacio', en: 'The space', pt: 'O espaço' }, p: { es: 'Comedor con mesa de vidrio para cuatro y una biblioteca que lo separa del dormitorio.', en: 'A dining area with a glass table for four and a bookcase that separates it from the bedroom.', pt: 'Mesa de jantar de vidro para quatro e uma estante que separa o quarto.' } },
      { t: { es: 'Para dormir', en: 'Sleeping', pt: 'Para dormir' }, p: { es: 'Dormitorio con cama matrimonial, TV y aire acondicionado. Hasta dos huéspedes, con ropa de cama y toallas incluidas.', en: 'A bedroom with a double bed, a TV and air conditioning. Up to two guests, bed linen and towels included.', pt: 'Quarto com cama de casal, TV e ar-condicionado. Até dois hóspedes, roupa de cama e toalhas incluídas.' } },
      { t: { es: 'La cocina', en: 'The kitchen', pt: 'A cozinha' }, p: { es: 'Cocina completa con horno, anafe, heladera y microondas.', en: 'Full kitchen with oven, cooktop, fridge and microwave.', pt: 'Cozinha completa com forno, cooktop, geladeira e micro-ondas.' } }
    ],
    amenities: { indoor: ['wifi', 'ac', 'kitchen', 'tv', 'linens'], outdoor: [], extras: ['concierge', 'transfer', 'tours'] },
    location: { text: { es: 'Sobre calle Belgrano, entre el centro y el Parque: la Calle Arístides Villanueva, con sus bares y restaurantes, queda a unas cuadras.', en: 'On Belgrano street, between downtown and the Park: Arístides Villanueva, with its bars and restaurants, is a few blocks away.', pt: 'Na rua Belgrano, entre o centro e o Parque: a Arístides Villanueva, com seus bares e restaurantes, fica a poucas quadras.' }, times: [['aristides', 10], ['park', 6], ['plaza', 12], ['airport', 20], ['lujan', 30]] }
  },
  'belgrano-ii': {
    beds: 2,
    gallery: rgmGal('belgrano-ii', 9),
    title: { es: 'Ventanales entre árboles, <em>a pasos de Arístides.</em>', en: 'Big windows onto the trees, <em>steps from Arístides.</em>', pt: 'Janelões entre árvores, <em>a passos da Arístides.</em>' },
    intro: { es: 'Un departamento de un dormitorio sobre calle Belgrano, con grandes ventanales a los árboles de la calle, comedor con mesa de madera para cuatro y cocina completa. Hasta tres huéspedes.', en: 'A one-bedroom apartment on Belgrano street, with big windows onto the street trees, a wooden dining table for four and a full kitchen. Up to three guests.', pt: 'Um apartamento de um quarto na rua Belgrano, com janelões para as árvores da rua, mesa de jantar de madeira para quatro e cozinha completa. Até três hóspedes.' },
    overview: [
      { t: { es: 'El espacio', en: 'The space', pt: 'O espaço' }, p: { es: 'Comedor con mesa de madera para cuatro, TV, aire acondicionado y una biblioteca que separa los ambientes.', en: 'A wooden dining table for four, a TV, air conditioning and a bookcase dividing the space.', pt: 'Mesa de jantar de madeira para quatro, TV, ar-condicionado e uma estante que divide os ambientes.' } },
      { t: { es: 'Para dormir', en: 'Sleeping', pt: 'Para dormir' }, p: { es: 'Dormitorio con una cama matrimonial y una individual, frente a un gran ventanal. Ropa de cama y toallas incluidas.', en: 'A bedroom with a double bed and a single bed, facing a large window. Bed linen and towels included.', pt: 'Quarto com uma cama de casal e uma de solteiro, de frente para um janelão. Roupa de cama e toalhas incluídas.' } },
      { t: { es: 'La cocina', en: 'The kitchen', pt: 'A cozinha' }, p: { es: 'Cocina completa con horno, anafe, heladera, microondas y mesada de granito.', en: 'Full kitchen with oven, cooktop, fridge, microwave and granite counters.', pt: 'Cozinha completa com forno, cooktop, geladeira, micro-ondas e bancada de granito.' } }
    ],
    amenities: { indoor: ['wifi', 'ac', 'kitchen', 'tv', 'linens'], outdoor: [], extras: ['concierge', 'transfer', 'tours'] },
    location: { text: { es: 'Sobre calle Belgrano, entre el centro y el Parque: la Calle Arístides Villanueva, con sus bares y restaurantes, queda a unas cuadras.', en: 'On Belgrano street, between downtown and the Park: Arístides Villanueva, with its bars and restaurants, is a few blocks away.', pt: 'Na rua Belgrano, entre o centro e o Parque: a Arístides Villanueva, com seus bares e restaurantes, fica a poucas quadras.' }, times: [['aristides', 10], ['park', 6], ['plaza', 12], ['airport', 20], ['lujan', 30]] }
  },
  'mitre-ii': {
    beds: 1,
    gallery: rgmGal('mitre-ii', 11),
    title: { es: 'Un monoambiente <em>pensado para dos.</em>', en: 'A studio <em>made for two.</em>', pt: 'Um estúdio <em>pensado para dois.</em>' },
    intro: { es: 'Un monoambiente práctico y luminoso sobre Av. Mitre, con cama matrimonial, kitchenette, escritorio y una vista abierta a la ciudad. Ideal para parejas o viajes de trabajo.', en: 'A bright, practical studio on Av. Mitre, with a double bed, kitchenette, desk and an open view over the city. Perfect for couples or work trips.', pt: 'Um estúdio prático e iluminado na Av. Mitre, com cama de casal, cozinha americana, escrivaninha e vista aberta da cidade. Ideal para casais ou viagens de trabalho.' },
    overview: [
      { t: { es: 'El espacio', en: 'The space', pt: 'O espaço' }, p: { es: 'Cama matrimonial, mesa para dos, escritorio, TV y aire acondicionado, todo en un ambiente luminoso.', en: 'A double bed, a table for two, a desk, a TV and air conditioning, all in one bright room.', pt: 'Cama de casal, mesa para dois, escrivaninha, TV e ar-condicionado, tudo num ambiente iluminado.' } },
      { t: { es: 'La cocina', en: 'The kitchen', pt: 'A cozinha' }, p: { es: 'Kitchenette con anafe, microondas y heladera, suficiente para desayunos y comidas simples.', en: 'Kitchenette with cooktop, microwave and fridge, enough for breakfasts and simple meals.', pt: 'Cozinha americana com cooktop, micro-ondas e geladeira, suficiente para cafés da manhã e refeições simples.' } }
    ],
    amenities: { indoor: ['wifi', 'ac', 'heating', 'kitchen', 'tv', 'desk', 'linens'], outdoor: ['cityview'], extras: ['concierge', 'transfer', 'tours'] },
    location: { text: { es: 'Sobre Av. Mitre, en el centro: Plaza Independencia a pocas cuadras y la Calle Arístides Villanueva a un paseo.', en: 'On Av. Mitre, downtown: Plaza Independencia a few blocks away and Arístides Villanueva within a short walk.', pt: 'Na Av. Mitre, no centro: a Plaza Independencia a poucas quadras e a Arístides Villanueva a uma caminhada.' }, times: [['plaza', 7], ['peatonal', 8], ['aristides', 15], ['park', 8], ['airport', 20], ['lujan', 30]] }
  },
  'espana-iii': {
    beds: { es: '1 + sillón', en: '1 + sofa', pt: '1 + sofá' },
    gallery: rgmGal('espana-iii', 7),
    title: { es: 'Luz, parquet <em>y la ciudad a pie.</em>', en: 'Light, parquet <em>and the city on foot.</em>', pt: 'Luz, parquet <em>e a cidade a pé.</em>' },
    intro: { es: 'Un departamento luminoso sobre Av. España, con piso de parquet, living-comedor amplio, un dormitorio y cocina completa. Afuera, una avenida arbolada con cafés y comercios.', en: 'A bright apartment on Av. España, with parquet floors, a roomy living-dining area, one bedroom and a full kitchen. Outside, a tree-lined avenue with cafés and shops.', pt: 'Um apartamento iluminado na Av. España, com piso de parquet, sala de estar e jantar ampla, um quarto e cozinha completa. Lá fora, uma avenida arborizada com cafés e lojas.' },
    overview: [
      { t: { es: 'El living', en: 'The living room', pt: 'A sala' }, p: { es: 'Ambiente amplio con ventanal, mesa para cuatro, TV y aire acondicionado. Tiene un sillón para un tercer huésped.', en: 'A spacious room with a large window, a table for four, a TV and air conditioning. A sofa sleeps a third guest.', pt: 'Ambiente amplo com janelão, mesa para quatro, TV e ar-condicionado. Tem um sofá para um terceiro hóspede.' } },
      { t: { es: 'El dormitorio', en: 'The bedroom', pt: 'O quarto' }, p: { es: 'Cama matrimonial, placard amplio y ventana a la calle. Ropa de cama y toallas incluidas.', en: 'A double bed, a large wardrobe and a street-facing window. Bed linen and towels included.', pt: 'Cama de casal, armário amplo e janela para a rua. Roupa de cama e toalhas incluídas.' } },
      { t: { es: 'La cocina', en: 'The kitchen', pt: 'A cozinha' }, p: { es: 'Cocina separada con horno, anafe, heladera y microondas.', en: 'Separate kitchen with oven, cooktop, fridge and microwave.', pt: 'Cozinha separada com forno, cooktop, geladeira e micro-ondas.' } }
    ],
    amenities: { indoor: ['wifi', 'ac', 'kitchen', 'tv', 'linens'], outdoor: ['elevator'], extras: ['concierge', 'transfer', 'tours'] },
    location: { text: { es: 'Sobre Av. España, una avenida arbolada del centro de Mendoza con cafés y comercios, a unos minutos a pie de Plaza Independencia y la peatonal Sarmiento.', en: 'On Av. España, a tree-lined avenue in downtown Mendoza with cafés and shops, a few minutes’ walk from Plaza Independencia and Sarmiento pedestrian street.', pt: 'Na Av. España, uma avenida arborizada do centro de Mendoza com cafés e lojas, a poucos minutos a pé da Plaza Independencia e do calçadão Sarmiento.' }, times: [['plaza', 10], ['peatonal', 8], ['aristides', 20], ['airport', 18], ['lujan', 35]] }
  },
  'aristides': {
    beds: { es: '2 + sofá cama', en: '2 + sofa bed', pt: '2 + sofá-cama' },
    gallery: rgmGal('aristides', 9),
    title: { es: 'En plena Arístides, <em>con la ciudad en la puerta.</em>', en: 'Right on Arístides, <em>with the city at your door.</em>', pt: 'Em plena Arístides, <em>com a cidade na porta.</em>' },
    intro: { es: 'Un departamento sobre la calle Arístides Villanueva, la de los bares y restaurantes de Mendoza, a pocas cuadras del Parque San Martín. Living con ventanal a los árboles, un dormitorio con dos camas y cocina completa, para hasta cuatro huéspedes.', en: 'An apartment on Arístides Villanueva, Mendoza’s street of bars and restaurants, a few blocks from Parque San Martín. A living room with a large window onto the trees, a bedroom with two beds and a full kitchen, for up to four guests.', pt: 'Um apartamento na rua Arístides Villanueva, a dos bares e restaurantes de Mendoza, a poucas quadras do Parque San Martín. Sala com janelão para as árvores, um quarto com duas camas e cozinha completa, para até quatro hóspedes.' },
    overview: [
      { t: { es: 'El living', en: 'The living room', pt: 'A sala' }, p: { es: 'Ventanal que da a los árboles, sofá cama para un cuarto huésped, mesa para cuatro, Smart TV, aire acondicionado y ventilador de techo.', en: 'A large window onto the trees, a sofa bed for a fourth guest, a table for four, a smart TV, air conditioning and a ceiling fan.', pt: 'Janelão para as árvores, sofá-cama para um quarto hóspede, mesa para quatro, Smart TV, ar-condicionado e ventilador de teto.' } },
      { t: { es: 'El dormitorio', en: 'The bedroom', pt: 'O quarto' }, p: { es: 'Cama matrimonial y cama individual, TV, aire acondicionado, ventilador de techo y placard. Ropa de cama y toallas incluidas.', en: 'A double bed and a single bed, a TV, air conditioning, a ceiling fan and a wardrobe. Bed linen and towels included.', pt: 'Cama de casal e cama de solteiro, TV, ar-condicionado, ventilador de teto e armário. Roupa de cama e toalhas incluídas.' } },
      { t: { es: 'La cocina', en: 'The kitchen', pt: 'A cozinha' }, p: { es: 'Cocina separada con horno, anafe, microondas, pava eléctrica, cafetera y desayunador.', en: 'Separate kitchen with oven, cooktop, microwave, electric kettle, coffee maker and a breakfast bar.', pt: 'Cozinha separada com forno, cooktop, micro-ondas, chaleira elétrica, cafeteira e balcão de café da manhã.' } }
    ],
    amenities: { indoor: ['wifi', 'ac', 'fan', 'kitchen', 'tv', 'linens'], outdoor: [], extras: ['concierge', 'transfer', 'tours'] },
    location: { text: { es: 'Sobre la calle Arístides Villanueva, el corredor de bares, cervecerías y restaurantes de Mendoza, a pocas cuadras del Parque San Martín y a unos minutos a pie de Plaza Independencia.', en: 'On Arístides Villanueva, Mendoza’s strip of bars, craft-beer spots and restaurants, a few blocks from Parque San Martín and a short walk from Plaza Independencia.', pt: 'Na rua Arístides Villanueva, o corredor de bares, cervejarias e restaurantes de Mendoza, a poucas quadras do Parque San Martín e a poucos minutos a pé da Plaza Independencia.' }, times: [['aristides', 1], ['park', 5], ['plaza', 12], ['peatonal', 15], ['airport', 20], ['lujan', 30]] }
  },
  'pedro-molina': {
    beds: { es: '1 + diván cama', en: '1 + daybed', pt: '1 + divã-cama' },
    gallery: rgmGal('pedro-molina', 10),
    title: { es: 'Cómodo y céntrico, <em>para cuatro.</em>', en: 'Comfortable and central, <em>for four.</em>', pt: 'Confortável e central, <em>para quatro.</em>' },
    intro: { es: 'Un departamento de un dormitorio en el centro de Mendoza, con living amplio, cocina separada y un diván que se abre en dos camas: ideal para parejas, familias o amigos que quieren moverse a pie.', en: 'A one-bedroom apartment in downtown Mendoza, with a roomy living area, a separate kitchen and a daybed that opens into two beds: ideal for couples, families or friends who want to get around on foot.', pt: 'Um apartamento de um quarto no centro de Mendoza, com sala ampla, cozinha separada e um divã que se abre em duas camas: ideal para casais, famílias ou amigos que querem andar a pé.' },
    overview: [
      { t: { es: 'El living', en: 'The living room', pt: 'A sala' }, p: { es: 'Diván con cama de abajo (dos camas individuales), mesa alta con banquetas, heladera y aire acondicionado.', en: 'A daybed with a pull-out (two single beds), a high table with stools, a fridge and air conditioning.', pt: 'Divã com cama auxiliar (duas camas de solteiro), mesa alta com banquetas, geladeira e ar-condicionado.' } },
      { t: { es: 'El dormitorio', en: 'The bedroom', pt: 'O quarto' }, p: { es: 'Cama matrimonial, TV y aire acondicionado. Ropa de cama y toallas incluidas.', en: 'A double bed, a TV and air conditioning. Bed linen and towels included.', pt: 'Cama de casal, TV e ar-condicionado. Roupa de cama e toalhas incluídas.' } },
      { t: { es: 'La cocina', en: 'The kitchen', pt: 'A cozinha' }, p: { es: 'Cocina separada con horno y anafe, y baño completo con ducha.', en: 'A separate kitchen with oven and cooktop, and a full bathroom with shower.', pt: 'Cozinha separada com forno e cooktop, e banheiro completo com chuveiro.' } }
    ],
    amenities: { indoor: ['wifi', 'ac', 'kitchen', 'tv', 'linens'], outdoor: [], extras: ['concierge', 'transfer', 'tours'] },
    location: { text: { es: 'Sobre la Av. Pedro Molina, en el centro de Mendoza, a pocas cuadras de las plazas España e Italia. La calle Arístides y Plaza Independencia quedan a unos diez minutos a pie.', en: 'On Av. Pedro Molina in downtown Mendoza, a few blocks from Plaza España and Plaza Italia. Arístides street and Plaza Independencia are about a ten-minute walk away.', pt: 'Na Av. Pedro Molina, no centro de Mendoza, a poucas quadras das praças España e Italia. A rua Arístides e a Plaza Independencia ficam a uns dez minutos a pé.' }, times: [['aristides', 10], ['plaza', 11], ['peatonal', 13], ['airport', 20], ['lujan', 30]] }
  },
  'catamarca': {
    beds: 1,
    gallery: rgmGal('catamarca', 9),
    title: { es: 'Para dos, <em>en pleno centro.</em>', en: 'For two, <em>right downtown.</em>', pt: 'Para dois, <em>em pleno centro.</em>' },
    intro: { es: 'Un departamento práctico y luminoso para parejas, con living comedor, kitchenette equipada y un dormitorio con baño, a pocas cuadras de la Av. San Martín.', en: 'A bright, practical apartment for couples, with a living-dining room, an equipped kitchenette and a bedroom with its bathroom, a few blocks from Av. San Martín.', pt: 'Um apartamento prático e iluminado para casais, com sala de estar e jantar, kitchenette equipada e um quarto com banheiro, a poucas quadras da Av. San Martín.' },
    overview: [
      { t: { es: 'El living', en: 'The living room', pt: 'A sala' }, p: { es: 'Smart TV, mesa redonda para cuatro, heladera bajo mesada y aire acondicionado.', en: 'A smart TV, a round table for four, an under-counter fridge and air conditioning.', pt: 'Smart TV, mesa redonda para quatro, frigobar e ar-condicionado.' } },
      { t: { es: 'El dormitorio', en: 'The bedroom', pt: 'O quarto' }, p: { es: 'Cama matrimonial con el baño al lado. Ropa de cama y toallas incluidas.', en: 'A double bed with the bathroom right next to it. Bed linen and towels included.', pt: 'Cama de casal com o banheiro ao lado. Roupa de cama e toalhas incluídas.' } },
      { t: { es: 'La kitchenette', en: 'The kitchenette', pt: 'A kitchenette' }, p: { es: 'Anafe eléctrico, microondas, pava eléctrica y tostadora.', en: 'An electric cooktop, a microwave, an electric kettle and a toaster.', pt: 'Cooktop elétrico, micro-ondas, chaleira elétrica e torradeira.' } }
    ],
    amenities: { indoor: ['wifi', 'ac', 'kitchen', 'tv', 'linens'], outdoor: [], extras: ['concierge', 'transfer', 'tours'] },
    location: { text: { es: 'Sobre la calle Catamarca, a unos tres minutos a pie de la Av. San Martín y cuatro de la Peatonal Sarmiento, con comercios, cafés y transporte a mano.', en: 'On Catamarca street, about a three-minute walk from Av. San Martín and four from Sarmiento pedestrian street, with shops, cafés and transport nearby.', pt: 'Na rua Catamarca, a uns três minutos a pé da Av. San Martín e quatro do calçadão Sarmiento, com lojas, cafés e transporte por perto.' }, times: [['sanmartin', 3], ['peatonal', 4], ['plaza', 9], ['airport', 18], ['lujan', 30]] }
  },
  'pasaje-san-martin-clasico': {
    beds: 4,
    gallery: rgmGal('pasaje-san-martin-clasico', 16),
    title: { es: 'Arañas de cristal <em>en un pasaje histórico.</em>', en: 'Crystal chandeliers <em>in a historic arcade.</em>', pt: 'Lustres de cristal <em>numa galeria histórica.</em>' },
    intro: { es: 'Un departamento de estilo clásico dentro del Pasaje San Martín, el edificio de la cúpula de vitrales sobre la Av. San Martín. Arañas de cristal, muebles antiguos, ventanas en arco y tres dormitorios, a pasos de la Peatonal.', en: 'A classic-style apartment inside the Pasaje San Martín, the building with the stained-glass dome on Av. San Martín. Crystal chandeliers, antique furniture, arched windows and three bedrooms, steps from the pedestrian street.', pt: 'Um apartamento de estilo clássico dentro do Pasaje San Martín, o prédio da cúpula de vitrais na Av. San Martín. Lustres de cristal, móveis antigos, janelas em arco e três quartos, a passos do calçadão.' },
    overview: [
      { t: { es: 'El living', en: 'The living room', pt: 'A sala' }, p: { es: 'Sillón capitoné azul, ventana con vitral, recibidor de paredes negras y aire acondicionado.', en: 'A blue tufted armchair, a stained-glass window, a black-walled entrance hall and air conditioning.', pt: 'Poltrona capitonê azul, janela com vitral, hall de paredes pretas e ar-condicionado.' } },
      { t: { es: 'Los dormitorios', en: 'The bedrooms', pt: 'Os quartos' }, p: { es: 'Tres dormitorios, con una cama matrimonial y tres individuales: para cinco personas. Uno tiene araña de cristal, ventana en arco y TV; otro, respaldo capitoné. Ropa de cama y toallas incluidas.', en: 'Three bedrooms with one double bed and three single beds, sleeping five. One has a crystal chandelier, an arched window and a TV; another, a tufted headboard. Bed linen and towels included.', pt: 'Três quartos, com uma cama de casal e três de solteiro: para cinco pessoas. Um tem lustre de cristal, janela em arco e TV; outro, cabeceira capitonê. Roupa de cama e toalhas incluídas.' } },
      { t: { es: 'Cocina y baño', en: 'Kitchen and bathroom', pt: 'Cozinha e banheiro' }, p: { es: 'Cocina con horno eléctrico, anafe, microondas, cafetera de cápsulas y pava. Baño con bañera.', en: 'A kitchen with an electric oven, cooktop, microwave, capsule coffee machine and kettle. Bathroom with a tub.', pt: 'Cozinha com forno elétrico, cooktop, micro-ondas, cafeteira de cápsulas e chaleira. Banheiro com banheira.' } }
    ],
    amenities: { indoor: ['wifi', 'ac', 'heating', 'kitchen', 'coffee', 'tv', 'linens'], outdoor: [], extras: ['concierge', 'transfer', 'tours'] },
    location: { text: { es: 'Dentro del Pasaje San Martín, sobre la Av. San Martín: la Peatonal Sarmiento a una cuadra y Plaza Independencia a unos minutos a pie.', en: 'Inside the Pasaje San Martín on Av. San Martín: Sarmiento pedestrian street one block away and Plaza Independencia a few minutes’ walk.', pt: 'Dentro do Pasaje San Martín, na Av. San Martín: o calçadão Sarmiento a uma quadra e a Plaza Independencia a poucos minutos a pé.' }, times: [['peatonal', 1], ['sanmartin', 1], ['plaza', 6], ['aristides', 19], ['airport', 18], ['lujan', 30]] }
  },
  'pasaje-san-martin-comic': {
    beds: 4,
    gallery: rgmGal('pasaje-san-martin-comic', 18),
    title: { es: 'Como dormir <em>dentro de un dibujo.</em>', en: 'Like sleeping <em>inside a drawing.</em>', pt: 'Como dormir <em>dentro de um desenho.</em>' },
    intro: { es: 'Un departamento único en Mendoza: paredes, muebles y hasta la araña del baño están pintados en blanco y negro, como una historieta. Dentro del Pasaje San Martín, a pasos de la Peatonal, para quienes buscan algo distinto.', en: 'A one-of-a-kind apartment in Mendoza: the walls, furniture and even the bathroom chandelier are painted in black and white, like a comic strip. Inside the Pasaje San Martín, steps from the pedestrian street, for anyone looking for something different.', pt: 'Um apartamento único em Mendoza: paredes, móveis e até o lustre do banheiro são pintados em preto e branco, como uma história em quadrinhos. Dentro do Pasaje San Martín, a passos do calçadão, para quem busca algo diferente.' },
    overview: [
      { t: { es: 'El living', en: 'The living room', pt: 'A sala' }, p: { es: 'Sillón blanco, mesa ratona, comedor y aire acondicionado.', en: 'A white sofa, a coffee table, a dining area and air conditioning.', pt: 'Sofá branco, mesa de centro, mesa de jantar e ar-condicionado.' } },
      { t: { es: 'Los dormitorios', en: 'The bedrooms', pt: 'Os quartos' }, p: { es: 'Tres dormitorios, con una cama matrimonial y tres individuales: para cinco personas. El de la matrimonial tiene ventana en arco y TV. Ropa de cama y toallas incluidas.', en: 'Three bedrooms with one double bed and three single beds, sleeping five. The one with the double bed has an arched window and a TV. Bed linen and towels included.', pt: 'Três quartos, com uma cama de casal e três de solteiro: para cinco pessoas. O da cama de casal tem janela em arco e TV. Roupa de cama e toalhas incluídas.' } },
      { t: { es: 'Cocina y baño', en: 'Kitchen and bathroom', pt: 'Cozinha e banheiro' }, p: { es: 'Cocina separada con cocina a gas y horno, heladera bajo mesada y pava. Baño con bañera con patas.', en: 'A separate kitchen with a gas stove and oven, an under-counter fridge and a kettle. Bathroom with a clawfoot tub.', pt: 'Cozinha separada com fogão a gás e forno, frigobar e chaleira. Banheiro com banheira com pés.' } }
    ],
    amenities: { indoor: ['wifi', 'ac', 'kitchen', 'tv', 'linens'], outdoor: [], extras: ['concierge', 'transfer', 'tours'] },
    location: { text: { es: 'Dentro del Pasaje San Martín, sobre la Av. San Martín: la Peatonal Sarmiento a una cuadra y Plaza Independencia a unos minutos a pie.', en: 'Inside the Pasaje San Martín on Av. San Martín: Sarmiento pedestrian street one block away and Plaza Independencia a few minutes’ walk.', pt: 'Dentro do Pasaje San Martín, na Av. San Martín: o calçadão Sarmiento a uma quadra e a Plaza Independencia a poucos minutos a pé.' }, times: [['peatonal', 1], ['sanmartin', 1], ['plaza', 6], ['aristides', 19], ['airport', 18], ['lujan', 30]] }
  },
  'zapata-house': {
    beds: 5,
    gallery: rgmGal('zapata-house', 16),
    title: { es: 'Una casa con patio <em>en plena ciudad.</em>', en: 'A house with a patio <em>in the city.</em>', pt: 'Uma casa com pátio <em>em plena cidade.</em>' },
    intro: { es: 'Una casa de techos altos, pisos calcáreos y puertas de madera, en la Quinta Sección. Galería vidriada con comedor, tres dormitorios y un patio con parrilla: para grupos y familias que quieren espacio propio cerca de Arístides y del parque.', en: 'A house with high ceilings, traditional tiled floors and wooden doors in the Quinta Sección neighbourhood. A glazed gallery with a dining table, three bedrooms and a patio with a barbecue: for groups and families who want their own space near Arístides and the park.', pt: 'Uma casa de tetos altos, pisos de ladrilho e portas de madeira, na Quinta Sección. Galeria envidraçada com mesa de jantar, três quartos e um pátio com churrasqueira: para grupos e famílias que querem espaço próprio perto da Arístides e do parque.' },
    overview: [
      { t: { es: 'El patio', en: 'The patio', pt: 'O pátio' }, p: { es: 'Patio propio con parrilla de piedra y sillones de exterior, para un asado al aire libre.', en: 'A private patio with a stone barbecue and outdoor chairs, made for an open-air asado.', pt: 'Pátio próprio com churrasqueira de pedra e poltronas de exterior, para um churrasco ao ar livre.' } },
      { t: { es: 'La galería y el living', en: 'Gallery and living room', pt: 'Galeria e sala' }, p: { es: 'Galería luminosa con ventanales y mesa para comer, y un living aparte con sillón, TV y aire acondicionado.', en: 'A bright gallery with large windows and a dining table, plus a separate living room with a sofa, a TV and air conditioning.', pt: 'Galeria iluminada com janelões e mesa para refeições, e uma sala separada com sofá, TV e ar-condicionado.' } },
      { t: { es: 'Los dormitorios', en: 'The bedrooms', pt: 'Os quartos' }, p: { es: 'Tres dormitorios para seis personas: uno con cama matrimonial y aire acondicionado, y dos con camas individuales (cuatro en total). Ropa de cama y toallas incluidas.', en: 'Three bedrooms for six guests: one with a double bed and air conditioning, and two with single beds (four in total). Bed linen and towels included.', pt: 'Três quartos para seis pessoas: um com cama de casal e ar-condicionado, e dois com camas de solteiro (quatro no total). Roupa de cama e toalhas incluídas.' } },
      { t: { es: 'La cocina', en: 'The kitchen', pt: 'A cozinha' }, p: { es: 'Cocina con horno, anafe, microondas, pava eléctrica, tostadora y vajilla, y lavarropas. Un baño con ducha.', en: 'A kitchen with oven, cooktop, microwave, electric kettle, toaster and tableware, plus a washing machine. One bathroom with shower.', pt: 'Cozinha com forno, cooktop, micro-ondas, chaleira elétrica, torradeira e louça, e máquina de lavar. Um banheiro com chuveiro.' } }
    ],
    amenities: { indoor: ['wifi', 'ac', 'heating', 'kitchen', 'washer', 'tv', 'hairdryer', 'linens'], outdoor: ['patio', 'grill'], extras: ['concierge', 'transfer', 'tours'] },
    location: { text: { es: 'Sobre Martín Zapata, en la Quinta Sección, un barrio tranquilo y arbolado: la calle Arístides a unos cinco minutos a pie y la entrada del Parque General San Martín a unos seis. El centro queda a unos veinte minutos caminando.', en: 'On Martín Zapata street in the Quinta Sección, a quiet, tree-lined neighbourhood: Arístides street is about five minutes on foot and General San Martín Park about six. Downtown is about a twenty-minute walk.', pt: 'Na rua Martín Zapata, na Quinta Sección, um bairro tranquilo e arborizado: a rua Arístides a uns cinco minutos a pé e o Parque General San Martín a uns seis. O centro fica a uns vinte minutos a pé.' }, times: [['aristides', 5], ['park', 6], ['plaza', 19], ['peatonal', 24], ['airport', 20], ['lujan', 30]] }
  },
  '9-de-julio': {
    beds: 3,
    gallery: rgmGal('9-de-julio', 10),
    title: { es: 'Amplio y clásico, <em>a metros de la Peatonal.</em>', en: 'Roomy and classic, <em>steps from the Peatonal.</em>', pt: 'Amplo e clássico, <em>a metros do calçadão.</em>' },
    intro: { es: 'Un departamento de pisos de parquet en pleno centro, en un cuarto piso con ascensor. Living y comedor amplios, dos dormitorios, dos baños y cocina separada, con la Peatonal Sarmiento casi en la puerta.', en: 'An apartment with parquet floors right downtown, on a fourth floor with a lift. A roomy living and dining area, two bedrooms, two bathrooms and a separate kitchen, with Sarmiento pedestrian street almost at the door.', pt: 'Um apartamento com piso de parquet em pleno centro, no quarto andar com elevador. Salas de estar e jantar amplas, dois quartos, dois banheiros e cozinha separada, com o calçadão Sarmiento quase na porta.' },
    overview: [
      { t: { es: 'El living y el comedor', en: 'Living and dining', pt: 'Sala de estar e jantar' }, p: { es: 'Sillón grande, sillones individuales, mesa de comedor, TV y aire acondicionado.', en: 'A large sofa, armchairs, a dining table, a TV and air conditioning.', pt: 'Sofá grande, poltronas, mesa de jantar, TV e ar-condicionado.' } },
      { t: { es: 'Los dormitorios', en: 'The bedrooms', pt: 'Os quartos' }, p: { es: 'Uno con cama matrimonial y aire acondicionado, y otro con dos camas individuales. Ropa de cama y toallas incluidas.', en: 'One with a double bed and air conditioning, and one with two single beds. Bed linen and towels included.', pt: 'Um com cama de casal e ar-condicionado, e outro com duas camas de solteiro. Roupa de cama e toalhas incluídas.' } },
      { t: { es: 'La cocina y los baños', en: 'Kitchen and bathrooms', pt: 'Cozinha e banheiros' }, p: { es: 'Cocina separada con horno, anafe, microondas y heladera con freezer. Dos baños completos con ducha, uno con lavarropas.', en: 'A separate kitchen with oven, cooktop, microwave and fridge-freezer. Two full bathrooms with shower, one with a washing machine.', pt: 'Cozinha separada com forno, cooktop, micro-ondas e geladeira com freezer. Dois banheiros completos com chuveiro, um com máquina de lavar.' } }
    ],
    amenities: { indoor: ['wifi', 'ac', 'heating', 'kitchen', 'coffee', 'washer', 'tv', 'hairdryer', 'linens'], outdoor: ['elevator'], extras: ['concierge', 'transfer', 'tours'] },
    location: { text: { es: 'Sobre 9 de Julio, en pleno centro: la Peatonal Sarmiento a una cuadra y Plaza Independencia a unos cuatro minutos a pie, con cafés, comercios y restaurantes alrededor.', en: 'On 9 de Julio street, right downtown: Sarmiento pedestrian street one block away and Plaza Independencia about a four-minute walk, with cafés, shops and restaurants all around.', pt: 'Na rua 9 de Julio, em pleno centro: o calçadão Sarmiento a uma quadra e a Plaza Independencia a uns quatro minutos a pé, com cafés, lojas e restaurantes ao redor.' }, times: [['peatonal', 1], ['plaza', 4], ['sanmartin', 3], ['aristides', 17], ['airport', 18], ['lujan', 30]] }
  },
  'gutierrez': {
    beds: 4,
    gallery: rgmGal('gutierrez', 12),
    title: { es: 'Tres dormitorios <em>y un balcón entre árboles.</em>', en: 'Three bedrooms <em>and a leafy balcony.</em>', pt: 'Três quartos <em>e uma varanda entre árvores.</em>' },
    intro: { es: 'Un departamento luminoso en un cuarto piso, a la altura de las copas de los árboles. Living con salida al balcón, comedor para seis, tres dormitorios con aire acondicionado y cocina completa con lavadero: ideal para familias y grupos de hasta seis.', en: 'A bright fourth-floor apartment level with the treetops. A living room opening onto the balcony, dining for six, three air-conditioned bedrooms and a full kitchen with laundry room: ideal for families and groups of up to six.', pt: 'Um apartamento iluminado no quarto andar, na altura das copas das árvores. Sala com saída para a varanda, mesa de jantar para seis, três quartos com ar-condicionado e cozinha completa com lavanderia: ideal para famílias e grupos de até seis pessoas.' },
    overview: [
      { t: { es: 'El living y el balcón', en: 'Living room and balcony', pt: 'Sala e varanda' }, p: { es: 'Sillones para todos, comedor para seis, TV, aire acondicionado y calefactor. El balcón da a los árboles de la calle.', en: 'Sofas for everyone, a dining table for six, a TV, air conditioning and a heater. The balcony looks onto the street trees.', pt: 'Sofás para todos, mesa de jantar para seis, TV, ar-condicionado e aquecedor. A varanda dá para as árvores da rua.' } },
      { t: { es: 'Los dormitorios', en: 'The bedrooms', pt: 'Os quartos' }, p: { es: 'Dos dormitorios con cama matrimonial y uno con dos camas individuales, los tres con aire acondicionado. Ropa de cama y toallas incluidas.', en: 'Two bedrooms with a double bed and one with two single beds, all three with air conditioning. Bed linen and towels included.', pt: 'Dois quartos com cama de casal e um com duas camas de solteiro, os três com ar-condicionado. Roupa de cama e toalhas incluídas.' } },
      { t: { es: 'La cocina y el lavadero', en: 'Kitchen and laundry', pt: 'Cozinha e lavanderia' }, p: { es: 'Cocina completa con horno, anafe, campana, microondas y heladera, y un lavadero con lavarropas. Un baño con ducha.', en: 'A full kitchen with oven, cooktop, hood, microwave and fridge, and a laundry room with a washing machine. One bathroom with shower.', pt: 'Cozinha completa com forno, cooktop, coifa, micro-ondas e geladeira, e lavanderia com máquina de lavar. Um banheiro com chuveiro.' } }
    ],
    amenities: { indoor: ['wifi', 'ac', 'heating', 'kitchen', 'washer', 'tv', 'linens'], outdoor: ['balcony'], extras: ['concierge', 'transfer', 'tours'] },
    location: { text: { es: 'Sobre la calle Gutiérrez, a unos dos minutos a pie de Plaza Chile y seis de Plaza Independencia, en una cuadra arbolada del centro.', en: 'On Gutiérrez street, about two minutes on foot from Plaza Chile and six from Plaza Independencia, on a tree-lined downtown block.', pt: 'Na rua Gutiérrez, a uns dois minutos a pé da Plaza Chile e seis da Plaza Independencia, numa quadra arborizada do centro.' }, times: [['plaza', 6], ['peatonal', 11], ['aristides', 13], ['airport', 18], ['lujan', 30]] }
  }
};
