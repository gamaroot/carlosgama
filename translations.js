const TRANSLATIONS = {
  en: {
    'page.title': 'Carlos Gama - Lead Software Engineer',

    'nav.home': 'Back to the start',
    'nav.next': 'Next',
    'nav.previous': 'Previous',


    'hero.role': 'Lead Software Engineer',
    'hero.spec': 'Mobile &amp; Platform Engineering',
    'hero.hint': 'Use the arrow keys',
    'hero.hint.touch': 'Swipe or press',

    'date.present': 'now',

    'say.lang': 'Hello!',

    'k.snapshot': 'About me',
    'k.work': 'Work',
    'k.automation': 'Automation',
    'k.research': 'User research',
    'k.ai': 'AI tooling',
    'k.leadership': 'Leadership',
    'k.platform': 'SDK &amp; stability',
    'k.journey': 'Experience',
    'k.toolbox': 'Skills',
    'k.project': 'Side project',
    'k.education': 'Education',
    'k.volunteer': 'Volunteering',
    'k.languages': 'Languages',
    'k.contact': 'Contact',

    'snap.title': '<span data-years="2010-10">16</span> years in software',
    'snap.text': 'I have built mobile apps since 2011. Along the way I automated builds and releases with CI/CD and created tools that help both developers and QA. Today I lead a team of engineers and QA at Gazeus Games.',

    'work.releases.title': 'Releases on autopilot',
    'work.releases.text': 'One command ships an SDK release: version, changelog, tests inside live apps, publish and team announcement. Zero manual steps.',
    'art.rel.version': 'Version',
    'art.rel.changelog': 'Changelog',
    'art.rel.test': 'App tests',
    'art.rel.publish': 'Publish',
    'art.rel.announce': 'Announce',

    'work.autotest.title': 'Apps that test themselves',
    'work.autotest.text': 'Every SDK build is installed into real apps and exercised on Android emulators and iOS simulators in parallel. Failures go straight to the owning team.',
    'art.test.formats': 'Banner &middot; Interstitial &middot; Rewarded',
    'art.test.networks': 'ad networks',

    'work.playtest.title': 'Playtest, built into the app',
    'work.playtest.text': 'With consent, a session records screen, voice and taps. Researchers replay it with transcript, heatmap, gaze and auto-flagged friction points.',
    'art.pt.transcript': 'Transcript',
    'art.pt.heat': 'Tap heatmap',
    'art.pt.gaze': 'Gaze',
    'art.pt.friction': 'Friction points',

    'work.survey.title': 'Surveys without a new build',
    'work.survey.text': 'An in-app survey platform: form builder, audience targeting and live results with per-question drop-off, in a survey page of about 8 KB.',
    'art.sv.results': 'Results',
    'art.sv.dropoff': 'Drop-off',

    'work.cockpit.title': 'Cockpit: a dashboard for Claude',
    'work.cockpit.text': "A mod I built for the team's AI assistant: a side panel with quota, every open session and what each teammate's agent is doing.",
    'art.cp.usage': 'Usage',
    'art.cp.sessions': 'Sessions',

    'work.collab.title': 'Collab: agents that work as a team',
    'work.collab.text': "Open a room, set a goal. A lead agent plans, splits the work across teammates' agents and hands tasks over when quota runs low. Jira updates itself.",
    'art.ad.algorithms': 'Algorithms',
    'art.ad.structures': '<tspan x="0" dy="-.52em">Data</tspan><tspan x="0" dy="1.08em">structures</tspan>',
    'art.ad.systems': 'Systems',
    'art.ad.networks': 'Networks',
    'art.ad.databases': 'Databases',
    'art.ad.testing': 'Testing',
    'art.ad.security': 'Security',
    'art.ad.ai': 'AI tools',
    'art.cl.task': 'Task',
    'art.cl.planning': 'planning',
    'art.cl.parts': '3 parts',
    'art.cl.title': 'Update the SDK',
    'art.cl.idle': 'idle',
    'art.cl.run': 'running',
    'art.cl.ask': 'asking',
    'art.cl.answer': 'answering',
    'art.cl.low': '92% of quota',
    'art.cl.out': 'out of quota',
    'art.cl.done': 'done',
    'art.cl.delivery': 'Delivery',
    'art.cl.todo': 'To do',
    'art.cl.doing': 'Doing',
    'art.cl.log.0': 'Room open, 4 agents joined',
    'art.cl.log.1': 'Plan: split into 3 parts',
    'art.cl.log.2': 'Unity asked, iOS answered',
    'art.cl.log.3': 'Quota low: QA takes over #1',
    'art.cl.log.4': 'All done',

    'work.roadmap.title': 'A roadmap scored every quarter',
    'work.roadmap.text': 'I plan each quarter in Jira and score projects on business impact, risk and effort, with product, QA, data and monetization. I also mentor engineers through pair programming and code review.',
    'art.rk.impact': 'Impact',
    'art.rk.risk': 'Risk',
    'art.rk.effort': 'Effort',
    'art.rk.now': 'This quarter',
    'art.rk.next': 'Next quarter',
    'art.rk.anr': 'ANR fixes',
    'art.rk.sdk': 'SDK update',

    'work.sdk.title': 'One SDK for nine apps',
    'work.sdk.text': 'A unified Kotlin SDK for ads, analytics and privacy, plus an ANR fix wave that helped cut user-perceived ANRs about 40% from peak.',
    'art.sdk.ads': 'Ads',
    'art.sdk.analytics': 'Analytics',
    'art.sdk.privacy': 'Privacy',

    'journey.0.role': 'Lead Software Engineer',
    'journey.0.where': 'Gazeus Games &middot; Montr&eacute;al, Canada&nbsp;<svg class="flag" viewBox="0 0 30 20" aria-hidden="true"><use href="#f-ca"/></svg>',
    'journey.0.text': 'I lead a team of 2 Engineers and 2 QA who own the Android, iOS and Unity SDKs behind 9 apps.',
    'journey.0.bullets': `
      <li>Maintain a Unity SDK bundle with native Android and iOS tools in Kotlin and Swift.</li>
      <li>Built its GitLab CI pipeline: changelog, release and app updates, all automated.</li>
      <li>Automated app builds and tests on Android emulators (Linux) and iOS simulators (Mac).</li>
      <li>Automated our engineering reviews: the team's work from GitLab, Jira and Slack becomes a presentation.</li>`,

    'journey.1.role': 'Mobile App Developer',
    'journey.1.where': 'Gazeus Games &middot; Rio de Janeiro, Brazil&nbsp;<svg class="flag" viewBox="0 0 30 20" aria-hidden="true"><use href="#f-br"/></svg>',
    'journey.1.text': "Rewrote Buraco Jogatina, Brazil's most popular classic card game, from native Android Java to Unity/C#. It became the company's top-grossing app.",
    'journey.1.bullets': `
      <li>Built games and tools in Android and Unity/C#.</li>
      <li>Implemented client-side online features: login, matchmaking, play with friends and more.</li>
      <li>Automated builds with GitLab CI and fastlane.</li>`,

    'journey.2.role': 'Early years',
    'journey.2.where': 'Rio de Janeiro, Brazil&nbsp;<svg class="flag" viewBox="0 0 30 20" aria-hidden="true"><use href="#f-br"/></svg>',
    'journey.2.bullets': `
      <li><b>2015</b> Brazilian Navy<span class="more">: ESB software in Java with Karaf and ServiceMix.</span></li>
      <li><b>2012</b> Oktagon Games<span class="more">: an online multiplayer Unity/C# game and a match-3 game in JavaScript.</span></li>
      <li><b>2012</b> True Systems<span class="more">: a Windows Phone app migrated to Android.</span></li>
      <li><b>2011</b> Declink<span class="more">: Rio's traffic-infraction system, Palm OS app migrated to Android.</span></li>
      <li><b>2010</b> Stefanini<span class="more">: desktop prototypes in .NET C#.</span></li>`,

    'toolbox.text': 'I build mobile apps, tools and SDKs, automate their releases and test them with AI agents.',
    'skills.testing': 'Test automation',
    'skills.profiling': 'App Profiling',
    'skills.ads': 'Ad Mediation',
    'skills.agents': 'Agent-driven QA',

    'project.zorvaken.text': 'An Android action RPG written in Kotlin and Jetpack Compose with no game engine: a pure-Kotlin simulation and AGSL shader effects.',
    'project.zorvaken.cta': 'View on Google Play',
    'project.zorvaken.video': 'Zorvaken gameplay',

    'edu.text': 'Game Programming in Canada, after Computer Engineering studies in Brazil.',
    'edu.0.degree': 'Advanced Diploma, Game Programming',
    'edu.0.detail': 'Centennial College, Canada&nbsp;<svg class="flag" viewBox="0 0 30 20" aria-hidden="true"><use href="#f-ca"/></svg> &middot; 2022 &rarr; 2025',
    'edu.0.badge': 'GPA 4.352 / 4.5',
    'edu.1.degree': "Bachelor's degree, Computer Engineering",
    'edu.1.detail': 'Infnet Institute, Brazil&nbsp;<svg class="flag" viewBox="0 0 30 20" aria-hidden="true"><use href="#f-br"/></svg> &middot; 2010 &rarr; 2015',
    'edu.incomplete': 'Incomplete',
    'edu.2.degree': 'EPCAR, Air Cadet Preparatory School',
    'edu.2.detail': 'Brazilian Air Force &middot; Barbacena, Brazil&nbsp;<svg class="flag" viewBox="0 0 30 20" aria-hidden="true"><use href="#f-br"/></svg>',
    'vol.0.role': 'S.O.S. Carandaí, Brazilian Air Force',
    'vol.0.org': 'Carandaí, Minas Gerais, Brazil&nbsp;<svg class="flag" viewBox="0 0 30 20" aria-hidden="true"><use href="#f-br"/></svg> &middot; Sep 2008',
    'vol.0.desc': 'Humanitarian aid to people left homeless by a hailstorm.',
    'vol.0.ref': 'News report on the storm',
    'vol.1.role': 'Program Advisory Committee',
    'vol.1.org': 'Centennial College, Canada&nbsp;<svg class="flag" viewBox="0 0 30 20" aria-hidden="true"><use href="#f-ca"/></svg> &middot; 2024 &rarr; now',
    'vol.1.desc': 'Advising the college on industry trends and curriculum relevance.',
    'vol.1.ref': 'Reference',

    'lang.portuguese': 'Portuguese',
    'lang.english': 'English',
    'lang.french': 'French',
    'lang.native': 'Native',
    'lang.advanced': 'Advanced',
    'lang.intermediate-advanced': 'Intermediate-Advanced',
    'lang.cert': 'Certificate',

    'contact.title': "Let's talk",
    'contact.text': 'Happy to chat in English or French',
    'contact.mail': 'Email',
    'contact.restart': 'Back to the start',
  },

  fr: {
    'page.title': 'Carlos Gama - Ingénieur Logiciel Principal',

    'nav.home': 'Revenir au début',
    'nav.next': 'Suivant',
    'nav.previous': 'Précédent',


    'hero.role': 'Ingénieur Logiciel Principal',
    'hero.spec': 'Ingénierie Mobile &amp; Plateforme',
    'hero.hint': 'Utilisez les flèches',
    'hero.hint.touch': 'Balayez ou appuyez sur',

    'date.present': "aujourd'hui",

    'say.lang': 'Bonjour !',

    'k.snapshot': 'À propos',
    'k.work': 'Réalisations',
    'k.automation': 'Automatisation',
    'k.research': 'Recherche UX',
    'k.ai': 'Outils IA',
    'k.leadership': 'Leadership',
    'k.platform': 'SDK &amp; stabilité',
    'k.journey': 'Expérience',
    'k.toolbox': 'Compétences',
    'k.project': 'Projet personnel',
    'k.education': 'Formation',
    'k.volunteer': 'Bénévolat',
    'k.languages': 'Langues',
    'k.contact': 'Contact',

    'snap.title': '<span data-years="2010-10">16</span> ans dans le logiciel',
    'snap.text': "Je crée des applis mobiles depuis 2011. J'ai aussi automatisé les builds et les livraisons avec la CI/CD et créé des outils qui aident les développeurs et les testeurs QA. Aujourd'hui, je dirige une équipe d'ingénieurs et de testeurs QA chez Gazeus Games.",

    'work.releases.title': 'Des livraisons en pilote automatique',
    'work.releases.text': "Une commande livre une version du SDK : numéro, changelog, tests dans de vraies applis, publication et annonce à l'équipe. Zéro étape manuelle.",
    'art.rel.version': 'Version',
    'art.rel.changelog': 'Changelog',
    'art.rel.test': 'Tests appli',
    'art.rel.publish': 'Publication',
    'art.rel.announce': 'Annonce',

    'work.autotest.title': 'Des applis qui se testent toutes seules',
    'work.autotest.text': "Chaque build du SDK est installé dans de vraies applis, puis testé en parallèle sur émulateurs Android et simulateurs iOS. Les échecs vont droit à l'équipe concernée.",
    'art.test.formats': 'Bannière &middot; Interstitiel &middot; Récompensée',
    'art.test.networks': 'réseaux pub',

    'work.playtest.title': "Le playtest, intégré à l'appli",
    'work.playtest.text': "Avec consentement, une session enregistre l'écran, la voix et les touchers. L'équipe la rejoue avec transcription, carte de chaleur, regard et points de friction détectés.",
    'art.pt.transcript': 'Transcription',
    'art.pt.heat': 'Carte de chaleur',
    'art.pt.gaze': 'Regard',
    'art.pt.friction': 'Points de friction',

    'work.survey.title': 'Des sondages sans nouveau build',
    'work.survey.text': "Une plateforme de sondages intégrée à l'appli : éditeur de formulaires, ciblage d'audience et résultats en direct avec abandon par question, dans une page de sondage d'environ 8 Ko.",
    'art.sv.results': 'Résultats',
    'art.sv.dropoff': 'Abandon',

    'work.cockpit.title': 'Cockpit : un tableau de bord pour Claude',
    'work.cockpit.text': "Un mod que j'ai créé pour l'assistant IA de l'équipe : un panneau latéral avec le quota, chaque session ouverte et l'activité de l'agent de chaque collègue.",
    'art.cp.usage': 'Utilisation',
    'art.cp.sessions': 'Sessions',

    'work.collab.title': 'Collab : des agents qui font équipe',
    'work.collab.text': "On ouvre une salle, on fixe un objectif. Un agent chef planifie, répartit le travail entre les agents de l'équipe et passe le relais quand le quota baisse. Jira se met à jour tout seul.",
    'art.ad.algorithms': 'Algorithmes',
    'art.ad.structures': '<tspan x="0" dy="-.52em">Structures</tspan><tspan x="0" dy="1.08em">de données</tspan>',
    'art.ad.systems': 'Systèmes',
    'art.ad.networks': 'Réseaux',
    'art.ad.databases': '<tspan x="0" dy="-.52em">Bases</tspan><tspan x="0" dy="1.08em">de données</tspan>',
    'art.ad.testing': 'Tests',
    'art.ad.security': 'Sécurité',
    'art.ad.ai': "Outils d'IA",
    'art.cl.task': 'Tâche',
    'art.cl.planning': 'planification',
    'art.cl.parts': '3 parties',
    'art.cl.title': 'Mettre à jour le SDK',
    'art.cl.idle': 'libre',
    'art.cl.run': 'en cours',
    'art.cl.ask': 'demande',
    'art.cl.answer': 'répond',
    'art.cl.low': '92 % du quota',
    'art.cl.out': 'quota épuisé',
    'art.cl.done': 'fait',
    'art.cl.delivery': 'Livraison',
    'art.cl.todo': 'À faire',
    'art.cl.doing': 'En cours',
    'art.cl.log.0': 'Salle ouverte, 4 agents entrés',
    'art.cl.log.1': 'Plan : découpage en 3 parties',
    'art.cl.log.2': 'Unity demande, iOS répond',
    'art.cl.log.3': 'Quota bas : QA reprend le #1',
    'art.cl.log.4': 'Tout est fait',

    'work.roadmap.title': 'Une feuille de route notée chaque trimestre',
    'work.roadmap.text': "Je planifie chaque trimestre dans Jira et je note les projets selon l'impact, le risque et l'effort, avec le produit, la QA, la data et la monétisation. J'encadre aussi des ingénieurs par la programmation en binôme et la revue de code.",
    'art.rk.impact': 'Impact',
    'art.rk.risk': 'Risque',
    'art.rk.effort': 'Effort',
    'art.rk.now': 'Ce trimestre',
    'art.rk.next': 'Trimestre suivant',
    'art.rk.anr': 'Correctifs ANR',
    'art.rk.sdk': 'Mise à jour SDK',

    'work.sdk.title': 'Un seul SDK pour neuf applis',
    'work.sdk.text': "Un SDK Kotlin unifié pour la publicité, l'analytique et la confidentialité, et une vague de correctifs qui a contribué à réduire d'environ 40 % les ANR perçus depuis leur pic.",
    'art.sdk.ads': 'Pubs',
    'art.sdk.analytics': 'Analytique',
    'art.sdk.privacy': 'Confidentialité',

    'journey.0.role': 'Ingénieur Logiciel Principal',
    'journey.0.where': 'Gazeus Games &middot; Montréal, Canada&nbsp;<svg class="flag" viewBox="0 0 30 20" aria-hidden="true"><use href="#f-ca"/></svg>',
    'journey.0.text': 'Je dirige une équipe de 2 ingénieurs et 2 testeurs QA responsables des SDK Android, iOS et Unity de 9 applis.',
    'journey.0.bullets': `
      <li>Maintenance d'un bundle de SDK Unity avec des outils natifs Android et iOS en Kotlin et Swift.</li>
      <li>Création de son pipeline GitLab CI : changelog, publication et mise à jour des applis, le tout automatisé.</li>
      <li>Automatisation des builds et des tests des applis sur émulateurs Android (Linux) et simulateurs iOS (Mac).</li>
      <li>Automatisation de nos revues d'ingénierie : le travail de l'équipe sur GitLab, Jira et Slack devient une présentation.</li>`,

    'journey.1.role': "Développeur d'Applications Mobiles",
    'journey.1.where': 'Gazeus Games &middot; Rio de Janeiro, Brésil&nbsp;<svg class="flag" viewBox="0 0 30 20" aria-hidden="true"><use href="#f-br"/></svg>',
    'journey.1.text': 'Réécriture de Buraco Jogatina, le jeu de cartes classique le plus populaire du Brésil, d\'Android natif en Java vers Unity/C#. C\'est devenu l\'appli la plus lucrative de l\'entreprise.',
    'journey.1.bullets': `
      <li>Création de jeux et d'outils sous Android et Unity/C#.</li>
      <li>Développement des fonctionnalités en ligne côté client : connexion, matchmaking, parties entre amis, etc.</li>
      <li>Automatisation des builds avec GitLab CI et fastlane.</li>`,

    'journey.2.role': 'Les débuts',
    'journey.2.where': 'Rio de Janeiro, Brésil&nbsp;<svg class="flag" viewBox="0 0 30 20" aria-hidden="true"><use href="#f-br"/></svg>',
    'journey.2.bullets': `
      <li><b>2015</b> Marine brésilienne<span class="more"> : logiciel ESB en Java avec Karaf et ServiceMix.</span></li>
      <li><b>2012</b> Oktagon Games<span class="more"> : un jeu Unity/C# multijoueur en ligne et un jeu match-3 en JavaScript.</span></li>
      <li><b>2012</b> True Systems<span class="more"> : migration d'une application Windows Phone vers Android.</span></li>
      <li><b>2011</b> Declink<span class="more"> : le système des infractions routières de Rio, application Palm OS migrée vers Android.</span></li>
      <li><b>2010</b> Stefanini<span class="more"> : prototypes d'applications de bureau en .NET C#.</span></li>`,

    'toolbox.text': "Je développe des applis mobiles, des outils et des SDK, j'automatise leurs livraisons et je les teste avec des agents IA.",
    'skills.testing': 'Tests automatisés',
    'skills.profiling': 'Profilage d\'applis',
    'skills.ads': 'Médiation publicitaire',
    'skills.agents': 'QA par agents',

    'project.zorvaken.text': "Un RPG d'action Android écrit en Kotlin et Jetpack Compose, sans moteur de jeu : une simulation en Kotlin pur et des effets de shaders AGSL.",
    'project.zorvaken.cta': 'Voir sur Google Play',
    'project.zorvaken.video': 'Séquence de jeu de Zorvaken',

    'edu.text': 'Programmation de jeux vidéo au Canada, après des études en ingénierie informatique au Brésil.',
    'edu.0.degree': 'Diplôme Avancé, Programmation de Jeux Vidéo',
    'edu.0.detail': 'Centennial College, Canada&nbsp;<svg class="flag" viewBox="0 0 30 20" aria-hidden="true"><use href="#f-ca"/></svg> &middot; 2022 &rarr; 2025',
    'edu.0.badge': 'GPA 4,352 / 4,5',
    'edu.1.degree': 'Baccalauréat, Ingénierie Informatique',
    'edu.1.detail': 'Infnet Institute, Brésil&nbsp;<svg class="flag" viewBox="0 0 30 20" aria-hidden="true"><use href="#f-br"/></svg> &middot; 2010 &rarr; 2015',
    'edu.incomplete': 'Non complété',
    'edu.2.degree': "EPCAR, école préparatoire des cadets de l'air",
    'edu.2.detail': 'Force aérienne &middot; Barbacena, Brésil&nbsp;<svg class="flag" viewBox="0 0 30 20" aria-hidden="true"><use href="#f-br"/></svg>',
    'vol.0.role': 'S.O.S. Carandaí, Force aérienne brésilienne',
    'vol.0.org': 'Carandaí, Minas Gerais, Brésil&nbsp;<svg class="flag" viewBox="0 0 30 20" aria-hidden="true"><use href="#f-br"/></svg> &middot; sept. 2008',
    'vol.0.desc': 'Aide humanitaire aux personnes laissées sans abri par une tempête de grêle.',
    'vol.0.ref': 'Article sur la tempête',
    'vol.1.role': 'Comité consultatif du Programme',
    'vol.1.org': 'Centennial College, Canada&nbsp;<svg class="flag" viewBox="0 0 30 20" aria-hidden="true"><use href="#f-ca"/></svg> &middot; 2024 &rarr; aujourd\'hui',
    'vol.1.desc': 'Conseil au collège sur les tendances du secteur et la pertinence du curriculum.',
    'vol.1.ref': 'Référence',

    'lang.portuguese': 'Portugais',
    'lang.english': 'Anglais',
    'lang.french': 'Français',
    'lang.native': 'Natif',
    'lang.advanced': 'Avancé',
    'lang.intermediate-advanced': 'Intermédiaire-Avancé',
    'lang.cert': 'Certificat',

    'contact.title': 'Parlons-en',
    'contact.text': "Au plaisir d'échanger en français ou en anglais",
    'contact.mail': 'Courriel',
    'contact.restart': 'Revenir au début',
  },
};
