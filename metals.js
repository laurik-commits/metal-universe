// The galaxies: name, short label, colour, and the words that name the metal in an Estonian or English question.
const GAL=[
['No single metal','No single metal',[.56,.61,.7],null],
['Ti-6Al-4V','Ti-6Al-4V',[.36,.62,1],'ti-?6al-?4v|ti64|tc4'],
['316L stainless steel','316L',[1,.76,.32],'316 ?l?'],
['Other steels','Other steels',[1,.5,.24],'teras|steel|maraging|17-4|h13|roostevaba|stainless'],
['Nickel superalloys','Nickel superalloys',[1,.36,.42],'nikli?|nikke|nickel|inconel|superalloy|supersulam|in718|in625'],
['Aluminium','Aluminium',[.62,.93,1],'alumiin|alumin|alsi'],
['Other titanium','Other titanium',[.44,.42,1],'titaan|titan'],
['High-entropy alloys','High-entropy alloys',[.86,.42,.98],'(kõrge |kõrg)?entroopia|high.entropy|entropy|hea\\b'],
['Copper alloys','Copper',[1,.6,.42],'vask|vase|copper|pronks|bronze|messing|brass'],
['Cobalt alloys','Cobalt',[.24,.5,.95],'koobalt|cobalt|cocr'],
['Magnesium, zinc and iron implants','Magnesium and zinc',[.5,.95,.72],'magneesium|magnesium|tsin[kg]|zinc'],
['Nickel-titanium','Nickel-titanium',[.98,.5,.76],'nitinool|nitinol|niti\\b|kujumälu|shape.memory'],
['Tungsten, tantalum and other refractory metals','Tungsten and tantalum',[.7,.68,.92],'volfram|tungsten|tantaal|tantalum|molübdeen|molybdenum|nioobium|niobium|refractory'],
['Glassy, magnetic, precious and other metals','Glassy and magnetic metals',[.35,.9,.86],'metallklaas|metallic glass|hõbe|silver|kuld|gold|kõvasulam|cemented carbide']];
const MW={6:[1,6],3:[2,3]};// "titanium" means both titanium galaxies, "steel" both steel ones, unless the narrower name is also there
const TOPICS=['Tensile properties','Microstructure and texture','Corrosion','Porosity and density','Fatigue','Surface roughness and finishing','Lattice and cellular structures','Composites and alloy modification','Multi-material and joining','Process physics and monitoring','Process window and part quality','Residual stress and distortion','Wear and friction','Powder and reuse','Toughness and impact','Biomedical','Creep and high temperature','Physical properties and NDT','Irradiation and nuclear','Geometry, accuracy and components','Hydrogen','Hardness','Topic unclear'];
// Inside a galaxy the stars take the colour of their subject, as in the 316L galaxy.
const FAM={straw:[1,.76,.32],copper:[1,.45,.24],violet:[.78,.42,.98],blue:[.28,.6,1],steel:[.8,.85,.9]};
const TF=['straw','violet','blue','copper','straw','copper','violet','violet','violet','copper','copper','copper','blue','copper','straw','steel','straw','steel','steel','steel','blue','straw','steel'];
const hex=c=>'rgb('+c.map(v=>Math.round(v*255))+')';
const STOP=new Set(('mis mida millest milline millised miks kuidas kas kus kui on ei ja või ning see seda sellest kõige rohkem vähem paremini parem mõjutab mõjutavad mõju mõjuta mõjub muudab sõltub suurendab vähendab parandab näita leia otsi artikkel artiklid artiklit lpbf slm prinditud printimine printimise printimisel trükitud laseriga laser laseri lasers kohta puhul uuritud uuritakse uurinud aga mitte pole võrdle võrreldes versus what which how does do the a an of in on is are and or to for with why when affect affects influence influences effect effects impact improve improves increase increases reduce reduces change changes show find me articles article about paper papers studied study but not compare best most can by from between vs than rather ma tahan teada palun parim parima jaoks enne pärast suurem väiksem omadus omadused omadusi properties property materjal metal metals metall metalli metallid metallide printing printed print additive manufacturing sulam sulami sulamid sulamite sulamist alloy alloys pulbersängis').split(' '));
