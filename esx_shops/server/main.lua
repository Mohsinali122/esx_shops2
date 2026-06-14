local function GetItemFromShop(itemName, zone)
	local zoneItems = Config.Zones[zone].Items
	for _, itemData in pairs(zoneItems) do
		if itemData.name == itemName then
			return true, itemData.price, itemData.label
		end
	end
	return false, 0, ""
end

RegisterServerEvent('esx_shops:buyItemsNew')
AddEventHandler('esx_shops:buyItemsNew', function(zone, items, payMethod)
	local source = source
	local xPlayer = ESX.GetPlayerFromId(source)
	
	if not xPlayer or not Config.Zones[zone] then return end

	local totalCost = 0
	local validItems = {}

	-- حساب التكلفة الإجمالية والتحقق الأمني من صحة الأسعار والعناصر المتواجدة بالمنطقة
	for _, v in ipairs(items) do
		local amount = ESX.Math.Round(v.qty)
		if amount > 0 then
			local exists, price, label = GetItemFromShop(v.name, zone)
			if exists then
				totalCost = totalCost + (price * amount)
				table.insert(validItems, { name = v.name, amount = amount, cost = (price * amount), label = label })
			end
		end
	end

	if totalCost <= 0 then return end

	-- التحقق من طريقة الدفع المفضلة للاعب ورصيده المالي الحالي
	local currentFunds = 0
	if payMethod == "bank" then
		currentFunds = xPlayer.getAccount('bank').money
	else
		currentFunds = xPlayer.getMoney()
	end

	if currentFunds >= totalCost then
		-- التحقق من سعة الأغراض والحقيبة للاعب أولاً
		local canCarry = true
		for _, item in ipairs(validItems) do
			if not xPlayer.canCarryItem(item.name, item.amount) then
				canCarry = false
				break
			end
		end

		if canCarry then
			if payMethod == "bank" then
				xPlayer.removeAccountMoney('bank', totalCost, "مشتريات عبر الفيزا البنكية")
			else
				xPlayer.removeMoney(totalCost, "مشتريات المتجر كاش")
			end

			for _, item in ipairs(validItems) do
				xPlayer.addInventoryItem(item.name, item.amount)
			end
			
			xPlayer.showNotification("تمت عملية الشراء بنجاح بقيمة $" .. totalCost)
		else
			xPlayer.showNotification("حقيبتك ممتلئة، لا يمكنك حمل هذه الأغراض!")
		end
	else
		xPlayer.showNotification("ليس لديك رصيد كافٍ لإتمام العملية!")
	end
end)