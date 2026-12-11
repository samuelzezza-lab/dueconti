import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q")?.trim() || "pasta").slice(0, 60);
  try {
    const response = await fetch(`https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(q)}`, { next: { revalidate: 21600 }, signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error("Recipe source unavailable");
    const data = await response.json() as { meals?: Array<Record<string, unknown>> | null };
    const meals = (data.meals || []).map(meal => ({
      id: meal.idMeal, name: meal.strMeal, image: meal.strMealThumb, category: meal.strCategory, area: meal.strArea,
      instructions: meal.strInstructions, sourceUrl: meal.strSource || meal.strYoutube,
      ingredients: Array.from({length:20}, (_,i) => ({ name: meal[`strIngredient${i+1}`], measure: meal[`strMeasure${i+1}`] })).filter(x => typeof x.name === "string" && x.name.trim())
    }));
    return NextResponse.json({ meals, source: "TheMealDB" }, { headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" } });
  } catch {
    return NextResponse.json({ error: "Le ricette non sono momentaneamente disponibili." }, { status: 502 });
  }
}
