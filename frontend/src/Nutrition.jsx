import { useState } from 'react'

const meals = {
  Breakfast: { Veg: [['🫓', 'Moong dal chilla + curd', 'Protein early can keep you full till lunch.'], ['🥣', 'Vegetable poha with peanuts', 'Add peas and peanuts to make it more filling.']], 'Non-veg': [['🍳', 'Masala omelette + 1 roti', 'Eggs give protein in minutes.']] },
  Lunch: { Veg: [['🍛', 'Rajma, salad and a small bowl of rice', 'Beans bring fibre and protein together.'], ['🥗', 'Dal, sabzi and jowar roti', 'A simple plate with plenty of fibre.']], 'Non-veg': [['🍗', 'Home-style chicken curry, roti, salad', 'Fill half the plate with vegetables.']] },
  Snack: { Veg: [['🥜', 'Roasted chana', 'Crunchy, cheap and filling.'], ['🍎', 'Fruit with a few nuts', 'Sweet, with something to slow you down.']], 'Non-veg': [['🥚', 'Boiled egg chaat', 'Add onion, lemon and pepper.']] },
  Dinner: { Veg: [['🧀', 'Paneer bhurji + millet roti', 'Protein makes a lighter dinner satisfying.'], ['🍲', 'Vegetable dal khichdi + curd', 'Comforting on tired days.']], 'Non-veg': [['🐟', 'Fish curry with vegetables', 'A tasty source of protein.']] },
}
const swaps = [['Sugary chai, 3 cups', 'Less sugar, or one cup swapped for buttermilk'], ['Packet chips', 'Roasted makhana or chana'], ['Cold drink', 'Nimbu pani without much sugar'], ['Maida bread', 'Whole-wheat or millet roti']]

export default function Nutrition() {
  const [diet, setDiet] = useState('Veg')
  const [pick, setPick] = useState({})

  return (
    <main className="mx-auto p-5">
      <h1>What’s on your plate today? 🍽️</h1>
      <div className="card mt-4 flex flex-wrap items-center gap-5 p-5">
        <div className="h-28 w-28 shrink-0 rounded-full border-8 border-white shadow-lg" role="img" aria-label="Half vegetables, a quarter protein, a quarter grains"
          style={{ background: 'conic-gradient(#22c55e 0 50%, #f97316 50% 75%, #eab308 75%)' }} />
        <div><h2 className="text-lg font-bold">The easy plate trick</h2><p>🟢 Half vegetables · 🟠 A quarter protein · 🟡 A quarter roti or rice</p></div>
      </div>

      <div className="mt-4 flex gap-2">
        {['Veg', 'Non-veg'].map((d) => (
          <button key={d} className={`plain rounded-full border px-5 py-2 font-semibold ${diet === d ? 'border-[#1d4ed8] bg-[#1d4ed8] text-white' : 'border-[#d0d5dd] bg-white'}`} onClick={() => { setDiet(d); setPick({}) }}>{d}</button>
        ))}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {Object.entries(meals).map(([time, options]) => {
          const list = options[diet]
          const i = (pick[time] ?? 0) % list.length
          const [icon, dish, why] = list[i]
          return (
            <section key={time} className="card p-5 text-center">
              <p className="text-sm font-semibold text-[#667085]">{time}</p>
              <p className="my-2 text-5xl">{icon}</p>
              <h2 className="text-lg font-bold">{dish}</h2>
              <p className="mt-1 text-sm">{why}</p>
              {list.length > 1 && <button className="underline mt-3 text-sm" onClick={() => setPick({ ...pick, [time]: i + 1 })}>Show me another ↻</button>}
            </section>
          )
        })}
      </div>

      <h2 className="mt-6 text-xl font-bold">Small swaps, not a strict diet</h2>
      {swaps.map(([from, to]) => <p key={from} className="card mt-2 p-3"><s className="text-[#667085]">{from}</s> → <b>{to}</b></p>)}
      <p className="mt-4 text-sm">General ideas, not a PCOS treatment. A dietitian can personalise them.</p>
    </main>
  )
}
