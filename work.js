// See my work: the four bags and what is in them. site.js draws the inventory and each item's card from this list.
// Pictures live in work/: <slug>-s.webp is the small one for the grid and the list, <slug>.webp the large one for the project's page.
// The businesses show a map of where they are (made from OpenStreetMap, see README), and places lists them with a link to each on Google Maps.
// cover: instead of a picture, a cover of the name in that colour (style.css), for a project with no picture at all.
// role and about are left out where they are not known yet; a project's page shows them only once they are filled in.
// steam: a game's Steam app, its trailer (played from Steam's own servers, under store_trailers/) and how many of its store screenshots are in work/steam/
// (<slug>-<n>.webp and the small <slug>-<n>s.webp); date: its release on Steam (GameDev is shown newest first); soon: not out yet on Steam.
// Each bag is shown by year, then name (site.js).
window.WORK = [
  {id:'biz', name:'Gurita Bisnis', unit:'businesses', line:'Pet and poultry shops, clothing, caffès and hobbies', items:[
    {slug:'giras-pet-house', name:'Giras Pet House', group:'Pet and Poultry', meta:'Pet shop · Semarang', chips:['Pet shop', 'Semarang', '3 outlets'],
      places:[['Wolter Monginsidi', 'https://maps.google.com/?q=Giras+Pet+House,+Jl.+Wolter+Monginsidi,+Tlogosari+Wetan,+Kec.+Pedurungan,+Kota+Semarang,+Jawa+Tengah+50196&ftid=0x2e708d45463e6b29:0x613bda410408f1c2'], ['Kartini', 'https://www.google.com/maps/place/Giras+Pet+Store/@-6.9849796,110.4362848,18z/data=!4m6!3m5!1s0x2e708dc0b998ee41:0xf266c01bf3a3fd82!8m2!3d-6.9850568!4d110.4373845!16s%2Fg%2F11txj92143'], ['Pasar Burung Karimata', 'https://maps.google.com/?q=GIRAS+PET+HOUSE+SEMARANG+1,+Ps.+Burung+Karimata,+Rejosari,+Kec.+Semarang+Tim.,+Kota+Semarang,+Jawa+Tengah+50125&ftid=0x2e708ca565bde8e7:0xe69c24bf8c63fb3f']],
      desc:'Pet food, gear and care from three outlets in Semarang: Wolter Monginsidi, Pasar Burung Karimata and Kartini.', link:['Visit the shop', 'https://lynk.id/giraspethouse']},
    {slug:'giras-poultry', name:'Giras Poultry', group:'Pet and Poultry', meta:'Poultry shop · Semarang', chips:['Poultry shop', 'Semarang'],
      places:[['Pasar Burung Karimata', 'https://maps.google.com/?q=Giras+Top+SMG,+Pasar+Burung+Karimata,+Rejosari,+Kec.+Semarang+Tim.,+Kota+Semarang,+Jawa+Tengah+50125&ftid=0x2e70f3b7e964a905:0x37d31f6aa386ca85']],
      desc:'Poultry supplies in Semarang, ordered by WhatsApp.', link:['Visit the shop', 'https://lynk.id/giraspoultry']},
    {slug:'disable-wardrobe', name:'Disable Wardrobe', group:'Distro and Clothing', meta:'Distro · Yogyakarta', chips:['Distro', 'Yogyakarta'],
      places:[['Disable Store, office and warehouse', 'https://www.google.co.id/maps/place/Disable+Store,+Office+%26+Warehouse/@-7.8251108,110.3558475,17z/data=!3m1!4b1!4m6!3m5!1s0x2e7a57879abbc5c1:0x491ec82627e33f12!8m2!3d-7.8251161!4d110.3584278!16s%2Fg%2F11bc7qvxxy']],
      desc:'A clothing label with its own store in Yogyakarta, also sold on Shopee, Tokopedia and Blibli.', link:['Visit the shop', 'https://linktr.ee/disable.wardrobe']},
    // its exact place is left out until it is known, so its map shows Bandung
    // its store as kizaruworldwide.com/about gives it; the site's front page now leads elsewhere (to a gambling site), so it has no link button
    {slug:'kizaru', name:'Kizaru', group:'Distro and Clothing', meta:'Distro · Bandung', chips:['Distro', 'Bandung', 'Since 2009'],
      places:[['Kizaru World Store, Jl. Laswi No.1', 'https://www.google.com/maps/search/?api=1&query=Kizaru+World+Store+Jl.+Laswi+No.1+Kacapiring+Bandung']],
      desc:'Japan graphic artwear from Bandung, made since 2009, with its own store on Jl. Laswi.'},
    // the rest, as the Linktree of the businesses has them (Resto and Caffè, Hobby), and their places from their own pages; ATJastip, Lunatica Store and
    // Gakufu sell online and no place of theirs is known, so they show their own mark
    {slug:'rumah-budhe', name:'Rumah Budhe', group:'Resto and Caffè', meta:'Caffè · Yogyakarta', chips:['Caffè', 'Yogyakarta'],
      places:[['Jl. Gambir CT X No.02, Caturtunggal', 'https://share.google/sNGUWZMhrH1LzE12c']],
      desc:'A homey coffee shop in Caturtunggal, Sleman, near the UGM and UNY campuses, where students come to study.', link:['Find it on Google', 'https://share.google/sNGUWZMhrH1LzE12c']},
    {slug:'rumatada', name:'Rumatada', group:'Resto and Caffè', meta:'Caffè · Surabaya', chips:['Caffè', 'Surabaya'],
      places:[['Rumatada Social Space', 'https://maps.app.goo.gl/mkcRAzQaLQLNpuDs5']],
      desc:'A social space and coffee stop in south Surabaya, with its menu on its own Linktree.', link:['Visit the caffè', 'https://linktr.ee/rumatada']},
    // only its city is known (its shops online say Kota Bekasi), so its map shows Bekasi
    {slug:'shumi', name:'Shumi Hobby Shop', group:'Hobby', meta:'Hobby shop · Bekasi', chips:['Hobby shop', 'Bekasi'],
      desc:'Figures (Nendoroid, scale figures, figma), manga and light novels, from Bekasi and sold online.', link:['Visit the shop', 'https://shumi.shop']},
    {slug:'atjastip', name:'ATJastip', group:'Hobby', meta:'Jastip · Japan', chips:['Jastip', 'Japan'],
      desc:'Jastip from Japan: shopping there on behalf of buyers in Indonesia.', link:['See it on Facebook', 'https://web.facebook.com/profile.php?id=100092446643541&sk=about']},
    {slug:'lunatica', name:'Lunatica Store', group:'Hobby', meta:'Game top-up', chips:['Top-up agent', 'Games'],
      desc:'Top-ups for games, ordered on lunaticastore.id or by WhatsApp.', link:['Visit the store', 'https://linktr.ee/lunaticastoreid']},
    {slug:'gakufu', name:'Gakufu', group:'Hobby', meta:'Sheet music', chips:['Sheet music', 'Japan'],
      desc:'Sheet music from Print Gakufu (ぷりんと楽譜).', link:['Visit the site', 'https://www.print-gakufu.com/']},
  ]},
  {id:'game', name:'GameDev', unit:'games', line:'Games on Steam', items:[
    {slug:'let-me-out', date:'2024-08-08', steam:{app:'1269520', trailer:'1269520/733560/013c99d732c2920592fe6013e56c0791b80f6873/1751212353', shots:5}, name:'Let Me Out', meta:'4Happy Studio · 2024', chips:['4Happy Studio', 'PID Games', '2024'],
      desc:'Alvin, a ten-year-old indigo child, searches for his mother in Mata Koetjhing, an old Javanese village, helped by his little sister’s spirit, a pet spider and the potions he brews.', link:['View on Steam', 'https://store.steampowered.com/app/1269520/']},
    {slug:'tellers-duty', date:'2026-06-12', steam:{app:'3428570', trailer:'3428570/1022648883/ef259304d1233da42f4dc08fd5f3d0c0740ec4be/1781249104', shots:5}, name:'Teller’s Duty', meta:'Hiscory · 2026', chips:['Hiscory', 'Gamersky Games', '2026'],
      desc:'1980: a teller’s job at Kertasia Bank, where a foolish government sets strange rules. Strict policies, difficult customers and hard choices, while saving for a mother’s hospital bills.', link:['View on Steam', 'https://store.steampowered.com/app/3428570/']},
    {slug:'sumatra', date:'2019-05-15', steam:{app:'610900', trailer:'610900/355176/730bd3560809f85b630a737f9b2fee202e36c051/1751108539', shots:5}, name:'Sumatra: Fate of Yandi', meta:'Cloak and Dagger Games · 2019', chips:['Cloak and Dagger Games', '2019'],
      desc:'After a landslide, Yandi has to find his way home through the rainforest of Sumatra, in a point-and-click adventure full of Indonesian folklore and nature.', link:['View on Steam', 'https://store.steampowered.com/app/610900/']},
    {slug:'unrivaled-heroes', date:'2026-10-15', steam:{app:'2690830', trailer:'2690830/858033/45dbe6ec1f6e671fefcb0dace0024672f93a0d57/1750943643', shots:5}, name:'Unrivaled Heroes: 2.5D Brawler', meta:'GingerSun Games · 2026', chips:['GingerSun Games', 'Soft Source', '2026'],
      desc:'A side-scrolling beat-’em-up with many heroes, each with their own martial arts and skills, epic bosses and local co-op for up to four players.', link:['View on Steam', 'https://store.steampowered.com/app/2690830/']},
    {slug:'legends-of-crystal', date:'2024-06-28', steam:{app:'1765090', trailer:'1765090/658375/f50f0a13b5769f92ce9d754ed32d42c8d687a0de/1751028618', shots:5}, name:'Legends of Crystal', meta:'GingerSun Games · 2024', chips:['GingerSun Games', '2024'],
      desc:'A turn-based RPG that brings Nusantara and Japan together: a child chosen by a god sets out to save a crystal split into six powers.', link:['View on Steam', 'https://store.steampowered.com/app/1765090/']},
    {slug:'grim-trials', date:'2026-08-20', steam:{app:'2621930', trailer:'2621930/1864314627/8ca2da13b43aaf120f6960ca83e09e8ecb57eb97/1787803852', shots:5}, name:'Grim Trials', meta:'Glory Jam · 2026', chips:['Glory Jam', 'Soft Source', '2026'],
      desc:'Hack and blast through the Academy, a training ground for would-be Grim Reapers, and uncover the life and the love you had before you died.', link:['View on Steam', 'https://store.steampowered.com/app/2621930/']},
    {slug:'brokenlore-follow', date:'2026-06-01', steam:{app:'2846530', trailer:'2846530/444799271/62441f7a8287a45921fb826a1f12ae068ca01ff5/1772527969', shots:5}, name:'BrokenLore: FOLLOW', meta:'Serafini Productions · 2026', chips:['Serafini Productions', 'Soft Source', '2026'],
      desc:'First-person psychological horror about Anne, who faces bullying, self-acceptance and worthlessness among surreal, symbolic creatures.', link:['View on Steam', 'https://store.steampowered.com/app/2846530/']},
    {slug:'brokenlore-miki-chan', date:'2027', steam:{app:'3975870', trailer:'3975870/390416873/f7c0c8fbb082c501b8d8297f7ce13099ae331682/1773664660', shots:5}, soon:true, name:'BrokenLore: MIKI-CHAN', meta:'Serafini Productions · 2027', chips:['Serafini Productions', 'Soft Source', '2027'],
      desc:'First-person psychological horror in a Japanese high school, where Miki-chan, a virtual assistant, turns jealous and obsessive.', link:['View on Steam', 'https://store.steampowered.com/app/3975870/']},
    {slug:'ugly-within', steam:{app:'5179740', trailer:'5179740/1850834558/8f55aff9401691b2b2dbd2c5c0b184d324205663/1793377342', shots:5}, soon:true, name:'Ugly Within | 醜イ', meta:'Yamaitachi · Coming soon', chips:['Yamaitachi', 'Serafini Productions', 'Coming soon'],
      desc:'Third-person survival horror in a traditional Japanese estate: switch between Shu, who sees the past, and Reiko, an exorcist, to uncover the secrets of the Kamata family.', link:['View on Steam', 'https://store.steampowered.com/app/5179740/']},
    {slug:'project-jurit', steam:{app:'3550400', trailer:'3550400/878146/5b154ade64107b7d3fdd3687e9d5161554287da5/1750859860', shots:5}, soon:true, name:'Project: Jurit', meta:'Afternoon Studio · Coming soon', chips:['Afternoon Studio', 'Coming soon'],
      desc:'Zombie survival horror in an Indonesian school, about survival, friendship and people facing a supernatural outbreak.', link:['View on Steam', 'https://store.steampowered.com/app/3550400/']},
    {slug:'azuras-crystals', date:'2024-12-12', steam:{app:'3104580', trailer:'3104580/737035/a2208ecb8b78b0bc0fa6f5ee0e975009c7a2ebde/1750975128', shots:5}, name:'Azura’s Crystals', meta:'Cranky Alien Games · 2024', chips:['Cranky Alien Games', 'Soft Source', '2024'],
      desc:'An adventure with Azura, who bonds with mythical creatures through the Primalis Crystals and makes the choices that shape her fate.', link:['View on Steam', 'https://store.steampowered.com/app/3104580/']},
    {slug:'reka', date:'2026-10-26', steam:{app:'1737870', trailer:'1737870/753628113/da82add4f4a1f74a39862b071af66ebaad2ebb98/1793008874', shots:5}, name:'REKA', meta:'Emberstorm Entertainment · 2026', chips:['Emberstorm Entertainment', 'Fireshine Games', '2026'],
      desc:'A cozy witch game drawn from Slavic folklore: build and decorate a walking chicken-legged hut and learn witchcraft from Baba Jaga.', link:['View on Steam', 'https://store.steampowered.com/app/1737870/']},
  ]},
  {id:'rnd', name:'Research and Development', short:'R&D', unit:'projects', line:'Browser games and AI tools', items:[
    {slug:'nusantara-opera', name:'Nusantara Opera', meta:'Music toy', chips:['Browser', 'Music toy'],
      desc:'An a cappella toy inspired by Blob Opera: chibi Indonesian animals sing in harmony as you drag them up and down.',
      about:'Songs from Indonesia and the world, singers grouped by animal, concert halls and opera houses to sing in, and tools to record, make music and play MIDI.', link:['Open the app', 'https://nusantaraopera.vercel.app/']},
    {slug:'nusantara-music', name:'Nusantara Music', meta:'Gamelan piano', chips:['Browser', 'Music game'],
      desc:'A gamelan piano in the browser: play songs on gamelan keys, or bring a MIDI file to play and listen to.',
      about:'Built on the same base as Nusantara Opera. The song list keeps growing, with public-domain songs only.', link:['Open the app', 'https://nusantaramusic.vercel.app/']},
    {slug:'kokoro-ai', name:'Kokoro.AI', meta:'AI companion', chips:['Web app', 'AI'],
      desc:'An AI companion with VTuber-style 3D avatars, to chat, vent, study or focus with.',
      about:'Bring your own VRM or VRoid model, or start with my own avatars, Krisna and Irelin.', link:['Open the app', 'https://kokoroai-nu.vercel.app/']},
    {slug:'stronghold-nusantara', name:'Stronghold: Nusantara', meta:'Strategy game', chips:['Browser', 'Strategy game'],
      desc:'A castle-building strategy game set in a Nusantara kingdom, in the spirit of Stronghold Crusader.',
      about:'A first playable prototype, about building walls and castles.', link:['Open the game', 'https://strongholdnusantara.vercel.app/']},
    {slug:'laga-klenik', name:'Laga Klenik', meta:'Lane-battle strategy', chips:['Browser', 'Strategy game', '32 spirits'],
      desc:'A lane-battle strategy game staged as a wayang shadow-puppet show: two camps send spirits from Indonesian folklore down one long lane, and the first to burn down the other side’s gunungan wins. A 12-night story, 1 vs 1, 2 vs 2, survive until dawn and two players on one keyboard, in two looks: painted puppets on white cloth or silhouettes on a lit screen.', link:['Open the game', 'https://lagaklenik.vercel.app/']},
  ]},
  {id:'learn', name:'E-Learning', unit:'tools', line:'Learn business by doing', items:[
    {slug:'mba-draw', name:'MBA Draw', meta:'Diagram editor', chips:['Browser', 'Diagram editor'],
      desc:'A diagram editor in the browser, in the spirit of draw.io and Visio, with templates for business, management and public service.',
      about:'Makers for SWOT, fishbone, 5 Whys, the Business Model Canvas and the marketing mix, and a copilot that works without AI.', link:['Open MBA Draw', 'https://www.mba-draw.online/']},
    {slug:'mba-lab', name:'MBA Lab', meta:'Business simulations', chips:['Browser', 'Simulations'], role:'Full-cycle developer',
      desc:'Small simulations of MBA ideas: change the numbers, make the call and see what follows.',
      about:'Simulations in eight areas, from finance and strategy to leadership, some of them made with classmates.', link:['Open MBA Lab', 'https://mba-lab.online/']},
  ]},
];
