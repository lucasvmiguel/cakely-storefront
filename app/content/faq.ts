import type { Locale } from "~/i18n/locales";

/** The FAQ in English, also used by the Markdown twin (/faq.md). */
export const faq = {
  title: "How Can We Help?",
  subtitle: "Find answers to common questions or contact our support team.",
  category: "General",
  items: [
    {
      q: "Do you have any vegan or gluten-free options?",
      a: "No. All our cakes contain milk, eggs, flour, and other ingredients.",
    },
    {
      q: "Where do you deliver your cakes?",
      a: "We currently deliver our cakes exclusively in Amsterdam - Netherlands.",
    },
    {
      q: "What do I need to do after placing my order?",
      a: "After you order on our website, you need to send the payment through Tikkie. Once we receive it, we’ll start preparing your order for delivery on the date you picked.",
    },
    {
      q: "What time will my order arrive?",
      a: "Delivery happens between 9:00 AM and 8:00 PM on Saturdays and Sundays. We can’t give a specific time.",
    },
    {
      q: "My order was wrong. What should I do?",
      a: "We are so sorry about that. Please contact us by email at contact@trycakely.com.",
    },
    {
      q: "What ingredients do the cakes contain (for allergies)?",
      a: "You can check all of the ingredients (and the allergies) on the product description.",
    },
    {
      q: "How long does it take to deliver?",
      a: "We deliver on weekends. If you place your order by Wednesday, we can deliver it the same week. Each cake is handmade, one at a time. This is what makes our cakes taste so much better than mass-produced ones!",
    },
  ],
};

export type Faq = typeof faq;

const nl: Faq = {
  title: "Hoe kunnen we helpen?",
  subtitle: "Vind antwoorden op veelgestelde vragen of neem contact op met onze klantenservice.",
  category: "Algemeen",
  items: [
    {
      q: "Hebben jullie vegan of glutenvrije opties?",
      a: "Nee. Al onze taartjes bevatten melk, eieren, bloem en andere ingrediënten.",
    },
    {
      q: "Waar bezorgen jullie?",
      a: "We bezorgen onze taartjes op dit moment alleen in Amsterdam.",
    },
    {
      q: "Wat moet ik doen nadat ik heb besteld?",
      a: "Nadat je op onze website hebt besteld, betaal je via Tikkie. Zodra we je betaling hebben ontvangen, beginnen we met je bestelling voor de bezorgdatum die je hebt gekozen.",
    },
    {
      q: "Hoe laat komt mijn bestelling aan?",
      a: "We bezorgen op zaterdag en zondag tussen 9:00 en 20:00. Een precieze tijd kunnen we niet geven.",
    },
    {
      q: "Mijn bestelling klopt niet. Wat moet ik doen?",
      a: "Dat vinden we heel vervelend. Stuur ons een e-mail via contact@trycakely.com.",
    },
    {
      q: "Welke ingrediënten zitten er in de taartjes (in verband met allergieën)?",
      a: "Alle ingrediënten (en allergenen) staan in de productbeschrijving.",
    },
    {
      q: "Hoe lang duurt de bezorging?",
      a: "We bezorgen in het weekend. Bestel je uiterlijk woensdag, dan kunnen we dezelfde week nog bezorgen. Elk taartje wordt met de hand gemaakt, één voor één. Daarom smaken onze taartjes zo veel beter dan die uit de fabriek!",
    },
  ],
};

const ptBR: Faq = {
  title: "Como podemos ajudar?",
  subtitle: "Encontre respostas para as dúvidas mais comuns ou fale com nossa equipe de atendimento.",
  category: "Geral",
  items: [
    {
      q: "Vocês têm opções veganas ou sem glúten?",
      a: "Não. Todos os nossos bolos contêm leite, ovos, farinha e outros ingredientes.",
    },
    {
      q: "Onde vocês entregam os bolos?",
      a: "No momento, entregamos nossos bolos somente em Amsterdã, na Holanda.",
    },
    {
      q: "O que preciso fazer depois de fazer meu pedido?",
      a: "Depois de fazer o pedido no nosso site, você precisa enviar o pagamento pelo Tikkie. Assim que o recebermos, começaremos a preparar seu pedido para entrega na data que você escolheu.",
    },
    {
      q: "A que horas meu pedido vai chegar?",
      a: "As entregas acontecem entre 9h e 20h, aos sábados e domingos. Não conseguimos informar um horário exato.",
    },
    {
      q: "Meu pedido veio errado. O que devo fazer?",
      a: "Sentimos muito por isso. Entre em contato com a gente pelo e-mail contact@trycakely.com.",
    },
    {
      q: "Quais ingredientes os bolos contêm (para alergias)?",
      a: "Você pode conferir todos os ingredientes (e os alérgenos) na descrição do produto.",
    },
    {
      q: "Quanto tempo leva a entrega?",
      a: "Entregamos nos fins de semana. Se você fizer o pedido até quarta-feira, podemos entregar na mesma semana. Cada bolo é feito à mão, um de cada vez. É isso que deixa nossos bolos muito mais gostosos do que os industrializados!",
    },
  ],
};

export const faqs: Record<Locale, Faq> = { en: faq, nl, "pt-BR": ptBR };
