import type { Language } from './types';

/** UI strings as [Uzbek, English]. Missing keys fall back to the key itself. */
const D: Record<string, [string, string]> = {
  'app.slogan': ["O'zingizni quring. Har kuni.", 'Build yourself. Every single day.'],
  'app.welcome': ['Xush kelibsiz, {name}', 'Welcome, {name}'],
  'app.welcomePlain': ['Xush kelibsiz', 'Welcome'],

  'tab.home': ['Bosh', 'Home'],
  'tab.sleep': ['Uyqu', 'Sleep'],
  'tab.deen': ['Din', 'Deen'],
  'tab.fitness': ['Mashq', 'Fitness'],
  'tab.study': ["O'qish", 'Study'],
  'tab.more': ['Yana', 'More'],

  'more.profile': ['Profil', 'Profile'],
  'more.profile.blurb': ['Rasm, men haqimda va maqsadlar', 'Photo, about me and goals'],
  'more.plan': ['2027 reja', '2027 Plan'],
  'more.plan.blurb': ['12 soha, oylik reja, haftalik va oylik hisobot', '12 areas, monthly plan, weekly and monthly reviews'],
  'more.reading': ['Kitoblar', 'Reading'],
  'more.reading.blurb': ["Kitoblar, sahifalar va o'qish vaqti", 'Books, pages and reading time'],
  'more.habits': ['Odatlar', 'Habits'],
  'more.habits.blurb': ['Kundalik odatlar va ketma-ketlik', 'Daily habits and streaks'],
  'more.nutrition': ['Ovqatlanish', 'Nutrition'],
  'more.nutrition.blurb': ['Ovqat, suv, oqsil va vazn', 'Meals, water, protein and weight'],
  'more.mind': ['Ruh va kundalik', 'Mind & Journal'],
  'more.mind.blurb': ["Kayfiyat, energiya, minnatdorchilik", 'Mood, energy, gratitude, reflection'],
  'more.goals': ['Maqsadlar', 'Goals'],
  'more.goals.blurb': ['Yillik, oylik va haftalik maqsadlar', 'Yearly, monthly and weekly goals'],
  'more.analytics': ['Tahlil', 'Analytics'],
  'more.analytics.blurb': ["So'nggi 7 kun natijalari", 'The last seven days at a glance'],
  'more.digital': ['Raqamli muvozanat', 'Digital Wellness'],
  'more.digital.blurb': ['Ekran vaqti, chegaralar, fokus', 'Screen time, limits and focus sessions'],
  'more.settings': ['Sozlamalar', 'Settings'],
  'more.settings.blurb': ['Joylashuv, namoz, maqsadlar, zaxira', 'Location, prayer, targets, backup'],

  'home.glance': ['Bugun bir qarashda', 'Today at a glance'],
  'home.prayer': ['Namoz', 'Prayer'],
  'home.habits': ['Odatlar', 'Habits'],
  'home.sleep': ['Uyqu', 'Sleep'],
  'home.exercise': ['Mashq', 'Exercise'],
  'home.study': ["O'qish", 'Study'],
  'home.water': ['Suv', 'Water'],
  'home.next': ['Keyingi namoz', 'Next prayer'],
  'home.prayersDone': ['{n}/5 namoz bajarildi', '{n}/5 prayers done'],
  'home.deen': ['Din', 'Deen'],
  'home.open': ['Ochish', 'Open'],
  'home.edit': ['Tahrirlash', 'Edit'],
  'home.target': ['Maqsad', 'Target'],
  'home.logged': ['qayd etildi', 'logged'],
  'home.notLogged': ['hali kiritilmagan', 'not logged yet'],
  'home.trained': ['Mashq qilindi', 'Trained'],
  'home.restDay': ['Dam olish kuni', 'Rest day'],
  'home.notYet': ['Hali emas', 'Not yet'],
  'home.entries': ['{n} ta yozuv', '{n} entries'],
  'home.screen': ['Ekran vaqti', 'Screen time'],
  'home.limit': ['Chegara', 'Limit'],
  'home.noHabits': ["Hali odat yo'q. Sozlamalarda qo'shing.", 'No habits yet. Add them in Settings.'],
  'home.upcoming': ['Yaqin vazifalar', 'Upcoming tasks'],
  'home.allDone': ['Hammasi bajarilgan', 'All caught up'],
  'home.noTasks': ["Ochiq vazifalar yo'q. Vazifalarni O'qish bo'limida qo'shing.", 'No open tasks. Add tasks in the Study tab.'],

  'profile.title': ['Profil', 'Profile'],
  'profile.photo': ['Profil rasmi', 'Profile photo'],
  'profile.changePhoto': ['Rasm tanlash', 'Choose photo'],
  'profile.removePhoto': ["Rasmni o'chirish", 'Remove photo'],
  'profile.name': ['Ism', 'Name'],
  'profile.city': ['Shahar', 'City'],
  'profile.about': ['Men haqimda', 'About me'],
  'profile.aboutHint': ["O'zingiz, yo'lingiz va maqsadingiz haqida qisqa yozing", 'Briefly write about yourself, your path and your aims'],
  'profile.goals': ['Asosiy maqsadlar', 'Main goals'],
  'profile.goalsHint': ['Har bir maqsadni yangi qatordan yozing', 'Write one goal per line'],
  'profile.language': ['Til', 'Language'],
  'profile.save': ['Saqlash', 'Save'],
  'profile.saved': ['Saqlandi', 'Saved'],
  'more.schedule': ['Jadval', 'Schedule'],
  'more.schedule.blurb': ['Kunlik reja: vaqt va ranglar bilan', 'Daily plan blocks with times and colors'],
  'home.now': ['Hozir', 'Now'],
  'home.leftIn': ['qoldi', 'left'],
  'home.in': ['keyin', 'in'],
  'home.today': ['Bugungi reja', "Today's plan"],
  'home.noPlan': ["Bugun uchun reja yo'q", 'No plan for today'],
  'home.noPlanText': ["Kunlik jadvalni Yana → Jadval bo'limida qo'shing.", 'Add your daily blocks in More → Schedule.'],
  'home.nowTag': ['Hozir', 'Now'],
  'home.enableReminders': ['Eslatmalarni yoqish', 'Turn on reminders'],
  'home.dayPassed': ["kun o'tdi", 'of the day passed'],
  'home.passed': ["o'tdi", 'passed'],
  'home.remaining': ['qoldi', 'remaining'],
  'intro.today': ['Bugungi rejalar', "Today's plan"],
  'intro.none': ["Bugun reja yo'q. Yana → Jadval bo'limida qo'shing.", 'No plan yet. Add it in More → Schedule.'],
  'profile.photoError': ["Rasmni o'qib bo'lmadi. Boshqa fayl tanlang.", "Couldn't read the image. Choose another file."],
};

/** Returns a translator for the chosen language. `{name}`-style placeholders are filled from `vars`. */
export function makeT(lang: Language) {
  const idx = lang === 'uz' ? 0 : 1;
  return (key: string, vars?: Record<string, string | number>): string => {
    const pair = D[key];
    let text = pair ? pair[idx] : key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) text = text.replace(`{${k}}`, String(v));
    }
    return text;
  };
}
