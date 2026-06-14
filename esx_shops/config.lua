Config = {}
Config.DrawDistance = 7.5
Config.MarkerSize = {x = 1.1, y = 0.7, z = 1.1}
Config.MarkerType =  29
Config.MarkerColor = {r = 50, g = 200, b = 50, a = 200}
Config.Locale = GetConvar('esx:locale', 'en')

Config.Zones = {
	TwentyFourSeven = {
		Items = {
			{ name = "bread", label = TranslateCap('bread'), price = 100, type = "food" },
			{ name = "water", label = TranslateCap('water'), price = 100, type = "drink" },
			{ name = "burger", label = "برجر", price = 150, type = "food" },
			{ name = "cola", label = "كولا", price = 50, type = "drink" },
			{ name = "bandage", label = "ضمادة", price = 300, type = "tools" }
		},
		Pos = {
			vector3(373.8, 325.8, 103.5),
			vector3(2557.4, 382.2, 108.6),
			vector3(-3038.9, 585.9, 7.9)
		},
		Size  = 0.8,
		Type  = 59,
		Color = 25,
		ShowBlip = true,
		ShowMarker = true
	},
	RobsLiquor = {
		Items = {
			{ name = "beer", label = "مشروب شعير", price = 120, type = "drink" },
			{ name = "water", label = TranslateCap('water'), price = 100, type = "drink" }
		},
		Pos = {
			vector3(1135.8, -982.2, 46.4)
		},
		Size  = 0.8,
		Type  = 59,
		Color = 25,
		ShowBlip = true,
		ShowMarker = true
	}
}