$(document).ready(function () {
  var gameArray = [];
  var myArray = [];
  var colors = ["green", "red", "yellow", "blue"];
  var score = 0;
  var count = 0;
  var _isEnded = false;

  function randColor() {
    let color = colors[Math.floor(Math.random() * colors.length)];
    gameArray.push(color);
    $.each(gameArray, function (i, element) {
      setTimeout(function () {
        $("audio#pop")[0].currentTime = 0;
        $("audio#pop")[0].play();
        $("#" + element).removeClass("half");
        $("#" + element).addClass("full");
        setTimeout(() => {
          $("#" + element).removeClass("full");
          $("#" + element).addClass("half");
        }, 200);
      }, i * 500);
    });
    myArray = [];
  }

  function touch(element) {
    $("audio#pop")[0].currentTime = 0;
    myArray.push(element);
    setTimeout(function () {
      $("#" + element).removeClass("half");
      $("#" + element).addClass("full");
      setTimeout(function () {
        $("#" + element).removeClass("full");
        $("#" + element).addClass("half");
      }, 100);
    }, 100);
    checkResults();
  }

  function checkResults() {
    console.log(
      "My array: " + myArray[count] + " | Game array: " + gameArray[count]
    );
    if (myArray[count] == gameArray[count]) {
      if (myArray.length <= gameArray.length) {
        count++;
      }
      $("audio#pop")[0].currentTime = 0;
      $("audio#pop")[0].play();
    } else {
      _isEnded = true;
    }

    if (!_isEnded) {
      if (JSON.stringify(myArray) == JSON.stringify(gameArray)) {
        setTimeout(function () {
          randColor();
        }, 1000);
        count = 0;
      }
      score++;
      $("#logo").html(score);
    } else {
      $("audio#buzz")[0].play();
      _isEnded = true;
      $("#logo").html("Retry");
      myArray = [];
      gameArray = [];
      setTimeout(function () {
        alert("Your Score: " + score);
        score = 0;
      }, 1000);
    }
  }

  $("#logo").click(function () {
    _isEnded = false;
    myArray = [];
    gameArray = [];
    randColor();
    $("#logo").html("0");
  });

  $("#green").click(function () {
    touch("green");
  });
  $("#red").click(function () {
    touch("red");
  });
  $("#yellow").click(function () {
    touch("yellow");
  });
  $("#blue").click(function () {
    touch("blue");
  });
});
