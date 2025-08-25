const socket = new WebSocket('ws://localhost:3000');

socket.onmessage = (event) => {
    const data = JSON.parse(event.data);
    
    if (data.type === 'checkoutResponse') {
        alert(`Total cost calculated by server: $${data.totalCost}`);
    } else {
        const item = JSON.parse(data.message);
        addItemToTable(item, data.channel);
    }
};

function addItemToTable(item, category) {
    const table = document.getElementById('foodItems');
    const row = table.insertRow();
    row.setAttribute('data-category', category);
    row.insertCell().textContent = item.type;
    row.insertCell().textContent = category;
    row.insertCell().textContent = "$" + item.price;
    row.insertCell().textContent = item.calories;
    row.insertCell().textContent = item.grams;

    row.onclick = () => {
        addToCart(row, item);
    };
}

let totalCost = 0;

function addToCart(row, item) {
    const cartTableBody = document.getElementById('shoppingCartTable').getElementsByTagName('tbody')[0];
    const cartRow = cartTableBody.insertRow();
    cartRow.setAttribute('data-item', item.id); 
    cartRow.insertCell().textContent = item.type;
    cartRow.insertCell().textContent = "$" + item.price;
    cartRow.insertCell().textContent = item.calories;
    cartRow.insertCell().textContent = item.grams;

    totalCost += item.price;
    updateTotalCost();
}

function updateTotalCost() {
    const totalCostElement = document.getElementById('totalCost');
    totalCostElement.textContent = `Total Cost: $${totalCost}`;
}

document.getElementById('checkoutButton').onclick = () => {

    const items = Array.from(document.querySelectorAll('#shoppingCart tr')).map(row => row.getAttribute('data-item'));
    socket.send(JSON.stringify({ type: 'checkout', items }));

    paypal.Buttons({
        createOrder: (data, actions) => {
            return actions.order.create({
                purchase_units: [{
                    amount: {
                        value: totalCost.toString()
                    }
                }]
            });
        },
        onApprove: (data, actions) => {
            return actions.order.capture().then((details) => {
                alert('Transaction completed by ' + details.payer.name.given_name);
                clearShoppingCart();
            });
        }
    }).render('#paypal-button-container');
};

function clearShoppingCart() {
    const cartTableBody = document.getElementById('shoppingCartTable').getElementsByTagName('tbody')[0];
    cartTableBody.innerHTML = '';
    totalCost = 0;
    updateTotalCost();
}


